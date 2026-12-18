import { Vector3 } from 'three';
import { latLngToVec3 } from '../core/geo';
import { estimateLabelSize } from './geo-labels';
import type { LabelPlacement } from './geo-labels';
import type { ResourceRegistry } from './resource-registry';
import type { Object3D } from 'three';

/**
 * Etiquetas DOM proyectadas por frame (corrección de etiquetas/zoom).
 *
 * Motivo del cambio: un sprite 3D anclado al globo no puede mantener un
 * tamaño legible en pantalla al acercar/alejar ni desplazarse en píxeles de
 * pantalla de forma fiable con la cámara móvil (la proyección inversa exige
 * la cámara, y el resultado seguía siendo un objeto 3D con perspectiva).
 * Las etiquetas DOM se colocan con `project()` en cada frame: mismo tamaño
 * en píxeles al acercar o alejar, desplazamiento anti-solape real en
 * pantalla, sin parpadeo (se reutiliza el elemento por id) y coste medido.
 *
 * El host no crea objetos Three: solo reutiliza `<span>` con clase
 * `atlas-label`, creados una vez por id y ocultos cuando no se usan.
 */
export class GeoLabelDomHost {
  private elements = new Map<string, HTMLElement>();
  private measured = new Map<string, { width: number; height: number }>();
  /** Fase 1: anillo DOM del destino seleccionado (sin geometría Three). */
  private markerEl: HTMLElement | null = null;
  private markerDestinoId: number | null = null;
  private fontPx = 16;

  constructor(
    private readonly container: HTMLElement,
    private readonly registry: ResourceRegistry,
    private readonly parent: Object3D
  ) {}

  /** Coloca las etiquetas elegidas en píxeles CSS del contenedor. */
  syncPlacements(
    placements: readonly LabelPlacement[],
    viewportWidth: number,
    viewportHeight: number,
    fontPx = 16
  ): void {
    void this.registry;
    void this.parent;
    if (fontPx !== this.fontPx) {
      this.fontPx = fontPx;
      for (const [id, el] of this.elements) {
        el.style.fontSize = `${fontPx}px`;
        this.measured.set(id, estimateLabelSize(el.textContent ?? '', fontPx));
      }
    }
    const wanted = new Set<string>();
    for (const p of placements) {
      const c = p.candidate;
      wanted.add(c.id);
      let el = this.elements.get(c.id);
      if (!el) {
        el = document.createElement('span');
        el.className = 'atlas-label';
        el.textContent = c.text;
        el.dataset['labelId'] = c.id;
        // Estilos en línea: el contenedor está dentro del encapsulado de
        // Angular y una clase de componente no alcanzaría estos nodos.
        el.style.cssText =
          'position:absolute;top:0;left:0;padding:4px 9px;border-radius:7px;' +
          `border:1px solid rgba(255,255,255,0.26);background:rgba(7,11,19,0.74);font:600 ${fontPx}px/1.35 'Space Grotesk',sans-serif;` +
          'color:rgba(255,250,240,0.97);text-shadow:0 1px 3px rgba(0,0,0,0.9),0 0 7px rgba(0,0,0,0.7);' +
          'white-space:nowrap;pointer-events:none;z-index:6;will-change:transform;';
        this.container.appendChild(el);
        this.elements.set(c.id, el);
        this.measured.set(c.id, estimateLabelSize(c.text, fontPx));
      }
      const size = this.measured.get(c.id) ?? estimateLabelSize(c.text, fontPx);
      const x = Math.round(p.centerPx.x - size.width / 2);
      const y = Math.round(p.centerPx.y - size.height / 2);
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.style.display = '';
      // El fondo se fija SIEMPRE en línea: estos nodos se crean fuera del
      // encapsulado de Angular, así que una clase del componente no los pinta.
      // Antes se borraba al deseleccionar y el nombre quedaba sin fondo, ilegible
      // sobre continentes luminosos y líneas geográficas.
      if (p.selected) {
        el.dataset['selected'] = 'true';
        el.style.background = 'rgba(212,168,87,0.94)';
        el.style.color = '#0a0e1f';
        el.style.borderColor = 'rgba(232,200,138,0.95)';
        el.style.fontWeight = '700';
      } else {
        delete el.dataset['selected'];
        el.style.background = 'rgba(7,11,19,0.74)';
        el.style.color = 'rgba(255,250,240,0.97)';
        el.style.borderColor = 'rgba(255,255,255,0.26)';
        el.style.fontWeight = '600';
      }
      if (p.offsetPx.x !== 0 || p.offsetPx.y !== 0) {
        el.dataset['offset'] = `${Math.round(p.offsetPx.x)},${Math.round(p.offsetPx.y)}`;
      } else {
        delete el.dataset['offset'];
      }
    }
    for (const [id, el] of this.elements) {
      if (!wanted.has(id)) el.style.display = 'none';
    }
    void viewportWidth;
    void viewportHeight;
  }

  /** Compatibilidad con la interfaz anterior (sin cámara: ancla provisional). */
  sync(placements: readonly LabelPlacement[]): void {
    this.syncPlacements(placements, 800, 500);
  }

  hideAll(): void {
    for (const el of this.elements.values()) el.style.display = 'none';
    this.clearDestinationMarker();
  }

  /**
   * Fase 1: anillo sobre la posición real del destino seleccionado.
   * Una sola etiqueta DOM reutilizada; se oculta en la cara posterior.
   */
  syncDestinationMarker(destinoId: number | null, centerPx: { x: number; y: number } | null): void {
    if (destinoId === null || !centerPx) {
      this.clearDestinationMarker();
      return;
    }
    if (!this.markerEl) {
      const el = document.createElement('span');
      el.className = 'atlas-destination-marker';
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText =
        'position:absolute;top:0;left:0;width:34px;height:34px;margin:-17px 0 0 -17px;' +
        'border:2px solid rgba(232,200,138,0.95);border-radius:9999px;pointer-events:none;z-index:7;' +
        'box-shadow:0 0 0 3px rgba(212,168,87,0.28),0 0 18px rgba(212,168,87,0.55);';
      this.container.appendChild(el);
      this.markerEl = el;
    }
    this.markerDestinoId = destinoId;
    this.markerEl.dataset['destinoId'] = String(destinoId);
    this.markerEl.style.display = '';
    this.markerEl.style.transform = `translate(${Math.round(centerPx.x)}px, ${Math.round(centerPx.y)}px)`;
  }

  clearDestinationMarker(): void {
    this.markerDestinoId = null;
    if (this.markerEl) this.markerEl.style.display = 'none';
  }

  /** Diagnóstico del marcador (auditoría de Fase 1). */
  destinationMarkerDiagnostics(): { destinoId: number | null; visible: boolean } {
    return {
      destinoId: this.markerDestinoId,
      visible: !!this.markerEl && this.markerEl.style.display !== 'none',
    };
  }

  /** Proyección de un ancla geográfica a píxeles CSS (uso del motor). */
  static projectAnchor(
    lat: number,
    lng: number,
    radius: number,
    camera: { project(v: Vector3): Vector3 },
    width: number,
    height: number
  ): { x: number; y: number } | null {
    const p = latLngToVec3(lat, lng, radius);
    const v = new Vector3(p.x, p.y, p.z).project(camera as never);
    if (v.z > 1) return null;
    return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
  }
}

export { estimateLabelSize };

/** FOV vertical compartido con la cámara del motor (42°). */
export const LABEL_FOV_DEG = 42;
