import { PerspectiveCamera } from 'three';

/**
 * Control de cámara del globo (F2). Sin dependencias extra:
 * arrastre con ratón/dedo para orbitar, rueda o pellizco para acercar.
 * Límites duros de distancia y de inclinación.
 * `update()` devuelve `true` cuando la cámara cambió.
 */

interface PointerSample {
  x: number;
  y: number;
}

const MIN_DISTANCE = 1.15;
const MAX_DISTANCE = 4.0;
const MIN_PITCH = -1.15;
const MAX_PITCH = 1.15;
const DRAG_SPEED = 0.005;
const WHEEL_SPEED = 0.0012;
const SMOOTHING = 0.18;
const EPSILON = 0.0001;

/**
 * Distancia canónica del encuadre de mundo (aspecto ancho).
 * La composición no baja de esta distancia aunque el aspecto pida menos.
 */
export const CANONICAL_DISTANCE = 2.6;

/** Margen de seguridad del encuadre: 4 % del lado corto del canvas. */
export const FRAMING_MARGIN = 0.04;

/** Cuánto puede alejarse el usuario por debajo del encuadre canónico. */
const FIT_ZOOM_OUT = 1.2;

/**
 * Distancia de cámara que encaja el disco del planeta (radio 1) dentro del
 * canvas sin recortarlo (H-02, decisión K-2 opción C: encuadre adaptativo).
 *
 * Fórmula. El radio proyectado del disco, con FOV vertical `fov`, a distancia
 * `d`, en un canvas de alto `H`, es
 *   R_px = (H/2) · tan(asin(1/d)) / tan(fov/2).
 * Se exige R_px = (1 − margen) · min(W, H)/2, con lo que
 *   tan(asin(1/d)) = tan(fov/2) · (1 − margen) · min(W,H)/H,
 * y despejando la distancia:
 *   d = sqrt(1 + 1 / (tan(fov/2) · (1 − margen) · min(1, aspecto))²).
 * El planeta queda protagonista: ocupa el 96 % del lado corto del canvas.
 * En horizontal el lado corto es el alto (d ≈ 2,886 para 42°); en vertical
 * manda el ancho y la distancia crece con el estrechamiento del canvas.
 */
export function fitDistanceForAspect(aspect: number, fovDeg: number): number {
  if (!Number.isFinite(aspect) || aspect <= 0) return CANONICAL_DISTANCE;
  if (!Number.isFinite(fovDeg) || fovDeg <= 0) return CANONICAL_DISTANCE;
  const tanHalfFov = Math.tan((fovDeg * Math.PI) / 360);
  const shortSide = (1 - FRAMING_MARGIN) * Math.min(1, aspect);
  return Math.sqrt(1 + 1 / Math.pow(tanHalfFov * shortSide, 2));
}

/**
 * Distancia de encaje para un viewport concreto y una franja inferior
 * reservada (hoja inferior de móvil o tablet vertical).
 *
 * El disco debe caber en `W × (H − franja)` con el margen de siempre. El
 * desplazamiento vertical se aplica con `setViewOffset`: la cámara proyecta
 * una ventana virtual de alto `Hf = H + franja` y muestra la franja
 * `[franja, H]`. La escala angular por píxel depende de `Hf`, y el centro
 * óptico queda en `(H − franja) / 2`: el centro del área libre.
 * De ahí k = (1 − margen) · min(W, H − franja) / (H + franja).
 * Con franja 0 coincide exactamente con `fitDistanceForAspect(W/H)`.
 */
export function fitDistanceForViewport(
  width: number,
  height: number,
  fovDeg: number,
  bottomInsetPx = 0
): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return CANONICAL_DISTANCE;
  }
  if (!Number.isFinite(fovDeg) || fovDeg <= 0) return CANONICAL_DISTANCE;
  const inset = Math.max(0, Number.isFinite(bottomInsetPx) ? bottomInsetPx : 0);
  const inner = Math.max(1, height - inset);
  const fullHeight = height + inset;
  const k = (Math.min(width, inner) / fullHeight) * (1 - FRAMING_MARGIN);
  const tanHalfFov = Math.tan((fovDeg * Math.PI) / 360);
  return Math.sqrt(1 + 1 / Math.pow(tanHalfFov * k, 2));
}

export const PLANET_MIN_DISTANCE = MIN_DISTANCE;
export const PLANET_MAX_DISTANCE = MAX_DISTANCE;

/** Estado de cámara guardable/restaurable (viaje inmersivo y regreso). */
export interface CameraSnapshot {
  yaw: number;
  pitch: number;
  distance: number;
  targetYaw: number;
  targetPitch: number;
  targetDistance: number;
}

export class PlanetControls {
  private yaw = 0.35;
  private pitch = 0.12;
  private distance = CANONICAL_DISTANCE;
  private targetYaw = 0.35;
  private targetPitch = 0.12;
  private targetDistance = CANONICAL_DISTANCE;

  private pointers = new Map<number, PointerSample>();
  private lastPinch = 0;
  private readonly smoothing: number;
  private aspectRatio = 1;
  /** Distancia de encaje vigente para el aspecto actual. */
  private fitDistance = CANONICAL_DISTANCE;
  /** Techo de alejamiento: crece con el encaje para no encerrar la cámara. */
  private maxDistance = MAX_DISTANCE;
  /** Tamaño real del canvas (0 = aún no informado; se usa el modo por aspecto). */
  private viewportW = 0;
  private viewportH = 0;
  /** Franja inferior reservada por la hoja (px CSS), objetivo y valor animado. */
  private bottomInsetTarget = 0;
  private bottomInsetCurrent = 0;

  private readonly onPointerDown = (event: PointerEvent): void => {
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.pointers.size === 2) this.lastPinch = this.pinchDistance();
    try {
      this.domElement.setPointerCapture(event.pointerId);
    } catch {
      /* un puntero sintético puede no existir; no es un fallo */
    }
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    const previous = this.pointers.get(event.pointerId);
    if (!previous) return;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (this.pointers.size === 1) {
      this.targetYaw -= (event.clientX - previous.x) * DRAG_SPEED;
      this.targetPitch += (event.clientY - previous.y) * DRAG_SPEED;
      this.targetPitch = clamp(this.targetPitch, MIN_PITCH, MAX_PITCH);
    } else if (this.pointers.size === 2) {
      const pinch = this.pinchDistance();
      if (this.lastPinch > 0 && pinch > 0) {
        this.zoomBy(this.lastPinch / pinch);
      }
      this.lastPinch = pinch;
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    this.pointers.delete(event.pointerId);
    if (this.pointers.size < 2) this.lastPinch = 0;
    try {
      this.domElement.releasePointerCapture(event.pointerId);
    } catch {
      /* ignorar punteros que el navegador ya liberó */
    }
  };

  private readonly onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    this.zoomBy(Math.exp(event.deltaY * WHEEL_SPEED));
  };

  constructor(
    private camera: PerspectiveCamera,
    private domElement: HTMLElement,
    options: { damping: boolean }
  ) {
    this.smoothing = options.damping ? SMOOTHING : 1;
    this.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.domElement.addEventListener('pointermove', this.onPointerMove);
    this.domElement.addEventListener('pointerup', this.onPointerUp);
    this.domElement.addEventListener('pointercancel', this.onPointerUp);
    this.domElement.addEventListener('wheel', this.onWheel, { passive: false });
    this.apply();
  }

  /** Aplica suavizado y recoloca la cámara. `true` si cambió. */
  update(): boolean {
    // La franja de la hoja inferior se interpola con el mismo suavizado: sin
    // saltos de cámara al abrir o plegar la hoja.
    let insetMoved = false;
    if (this.bottomInsetCurrent !== this.bottomInsetTarget) {
      const rem = this.bottomInsetTarget - this.bottomInsetCurrent;
      if (Math.abs(rem) < 0.5) this.bottomInsetCurrent = this.bottomInsetTarget;
      else this.bottomInsetCurrent += rem * this.smoothing;
      this.applyViewOffset();
      insetMoved = true;
    }
    const dy = this.targetYaw - this.yaw;
    const dp = this.targetPitch - this.pitch;
    const dd = this.targetDistance - this.distance;
    if (Math.abs(dy) < EPSILON && Math.abs(dp) < EPSILON && Math.abs(dd) < EPSILON) {
      return insetMoved;
    }
    this.yaw += dy * this.smoothing;
    this.pitch += dp * this.smoothing;
    this.distance += dd * this.smoothing;
    this.apply();
    return true;
  }

  dispose(): void {
    this.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.domElement.removeEventListener('pointercancel', this.onPointerUp);
    this.domElement.removeEventListener('wheel', this.onWheel);
    this.pointers.clear();
  }

  getDistance(): number {
    return this.distance;
  }

  getViewDirection(): { x: number; y: number; z: number } {
    const p = this.camera.position;
    const len = Math.hypot(p.x, p.y, p.z) || 1;
    return { x: p.x / len, y: p.y / len, z: p.z / len };
  }

  /**
   * Orienta la cámara hacia una dirección unitaria (foco a un destino).
   * Sin crear bucles nuevos: el cambio se consume en el `update()` del bucle
   * único del motor, con el mismo suavizado de arrastre/rueda.
   */
  focusOn(dir: { x: number; y: number; z: number }, preferredDistance = 2.1): void {
    const len = Math.hypot(dir.x, dir.y, dir.z) || 1;
    const x = dir.x / len;
    const y = dir.y / len;
    const z = dir.z / len;
    let yaw = Math.atan2(x, z);
    // Camino corto: misma dirección con el giro equivalente más cercano al
    // objetivo actual, para no dar una vuelta completa al planeta.
    while (yaw - this.targetYaw > Math.PI) yaw -= Math.PI * 2;
    while (yaw - this.targetYaw < -Math.PI) yaw += Math.PI * 2;
    this.targetYaw = yaw;
    this.targetPitch = clamp(Math.asin(clamp(y, -1, 1)), MIN_PITCH, MAX_PITCH);
    this.targetDistance = clamp(preferredDistance, MIN_DISTANCE, this.maxDistance);
  }

  /** Guarda el estado completo de la cámara (antes de la inmersión). */
  snapshot(): CameraSnapshot {
    return {
      yaw: this.yaw,
      pitch: this.pitch,
      distance: this.distance,
      targetYaw: this.targetYaw,
      targetPitch: this.targetPitch,
      targetDistance: this.targetDistance,
    };
  }

  /**
   * Restaura un estado guardado. Solo cambia los objetivos: el `update()`
   * del bucle único lleva la cámara de vuelta con el mismo suavizado, sin
   * saltos ni segundo bucle (corrige H-05).
   */
  restore(snapshot: CameraSnapshot): void {
    this.targetYaw = snapshot.targetYaw;
    this.targetPitch = clamp(snapshot.targetPitch, MIN_PITCH, MAX_PITCH);
    this.targetDistance = clamp(snapshot.targetDistance, MIN_DISTANCE, this.maxDistance);
  }

  private zoomBy(factor: number): void {
    this.targetDistance = clamp(this.targetDistance * factor, MIN_DISTANCE, this.maxDistance);
  }

  private pinchDistance(): number {
    const [a, b] = Array.from(this.pointers.values());
    if (!a || !b) return 0;
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  /**
   * Reencuadra el planeta para el aspecto actual (H-02).
   * El desplazamiento se aplica por igual a la distancia y al objetivo, de
   * modo que se conserva el zoom que el usuario haya aplicado y el encuadre
   * vuelve al valor canónico al recuperar el tamaño original.
   */
  setAspectRatio(aspect: number): void {
    if (!Number.isFinite(aspect) || aspect <= 0) return;
    const fit = Math.max(
      CANONICAL_DISTANCE,
      fitDistanceForAspect(aspect, this.camera.fov)
    );
    const delta = fit - this.fitDistance;
    this.aspectRatio = aspect;
    this.fitDistance = fit;
    this.maxDistance = Math.max(MAX_DISTANCE, fit + FIT_ZOOM_OUT);
    if (delta !== 0) {
      this.distance = clamp(this.distance + delta, MIN_DISTANCE, this.maxDistance);
      this.targetDistance = clamp(this.targetDistance + delta, MIN_DISTANCE, this.maxDistance);
    }
    this.apply();
  }

  getAspectRatio(): number {
    return this.aspectRatio;
  }

  /**
   * Registra el tamaño real del canvas y la franja inferior vigente.
   * Reencuadre instantáneo (como hasta ahora en resize): conserva el zoom del
   * usuario sumando el mismo delta a la distancia y al objetivo.
   */
  setViewport(width: number, height: number, bottomInsetPx = this.bottomInsetTarget): void {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
    this.viewportW = width;
    this.viewportH = height;
    this.aspectRatio = width / height;
    this.bottomInsetTarget = Math.max(0, Number.isFinite(bottomInsetPx) ? bottomInsetPx : 0);
    this.bottomInsetCurrent = this.bottomInsetTarget;
    const fit = Math.max(
      CANONICAL_DISTANCE,
      fitDistanceForViewport(width, height, this.camera.fov, this.bottomInsetTarget)
    );
    const delta = fit - this.fitDistance;
    this.fitDistance = fit;
    this.maxDistance = Math.max(MAX_DISTANCE, fit + FIT_ZOOM_OUT);
    if (delta !== 0) {
      this.distance = clamp(this.distance + delta, MIN_DISTANCE, this.maxDistance);
      this.targetDistance = clamp(this.targetDistance + delta, MIN_DISTANCE, this.maxDistance);
    }
    this.apply();
    this.applyViewOffset();
  }

  /**
   * Reserva o libera la franja inferior (hoja abierta o plegada) con
   * transición suave: el encaje cambia el objetivo de distancia (lo interpola
   * `update()`) y la cámara aplica el desplazamiento vertical por proyección.
   * Al liberar la franja se vuelve exactamente al encaje anterior.
   */
  setBottomInset(insetPx: number): void {
    const target = Math.max(0, Number.isFinite(insetPx) ? insetPx : 0);
    if (target === this.bottomInsetTarget) return;
    this.bottomInsetTarget = target;
    if (this.viewportW <= 0 || this.viewportH <= 0) {
      this.bottomInsetCurrent = target;
      return;
    }
    const fit = Math.max(
      CANONICAL_DISTANCE,
      fitDistanceForViewport(this.viewportW, this.viewportH, this.camera.fov, target)
    );
    const delta = fit - this.fitDistance;
    this.fitDistance = fit;
    this.maxDistance = Math.max(MAX_DISTANCE, fit + FIT_ZOOM_OUT);
    if (delta !== 0) {
      // Solo el objetivo: `update()` lleva la cámara con el suavizado actual.
      this.targetDistance = clamp(this.targetDistance + delta, MIN_DISTANCE, this.maxDistance);
    }
  }

  /** Franja inferior animada actual (diagnóstico). */
  getBottomInset(): number {
    return this.bottomInsetCurrent;
  }

  /**
   * Desplaza la imagen hacia arriba media franja usando la ventana de
   * proyección de la cámara (sin tocar el planeta: no hay escala deformada).
   * Con franja 0 limpia la ventana y devuelve el aspecto normal.
   */
  private applyViewOffset(): void {
    if (this.viewportW <= 0 || this.viewportH <= 0) return;
    const w = this.viewportW;
    const h = this.viewportH;
    const inset = this.bottomInsetCurrent;
    if (inset > 0.5) {
      this.camera.setViewOffset(w, h + inset, 0, inset, w, h);
    } else if (this.camera.view && this.camera.view.enabled) {
      this.camera.clearViewOffset();
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  }

  /** Distancia de encaje vigente (diagnóstico de encuadre). */
  getFitDistance(): number {
    return this.fitDistance;
  }

  /** Techo actual de alejamiento (depende del aspecto). */
  getMaxDistance(): number {
    return this.maxDistance;
  }

  private apply(): void {
    const cosPitch = Math.cos(this.pitch);
    const effectiveDistance = this.distance;
    this.camera.position.set(
      effectiveDistance * cosPitch * Math.sin(this.yaw),
      effectiveDistance * Math.sin(this.pitch),
      effectiveDistance * cosPitch * Math.cos(this.yaw)
    );
    this.camera.lookAt(0, 0, 0);
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
