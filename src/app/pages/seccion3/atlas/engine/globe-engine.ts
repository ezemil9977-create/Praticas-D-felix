import {
  Group,
  NoToneMapping,
  PerspectiveCamera,
  Raycaster,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { Vec3 } from '../core/geo';
import { latLngToVec3 } from '../core/geo';
import { resolvePerfTier, type PerfTier } from '../core/perf-tier';
import type { GeoLayerState } from '../core/geo-state';
import { normalizeGeoState } from '../core/geo-state';
import { PlanetControls } from './planet-controls';
import { addFrameTask, FrameHandle } from './frame-loop';
import { addCloudLayer, buildGlobeScene } from './scene-builder';
import { ResourceRegistry } from './resource-registry';
import { DEFAULT_SUN_DIR } from './globe-material';
import { applySunDirection } from './sun-light';
import { AtlasPost } from './post-processing';
import {
  AMBIENT_DEFAULTS,
  AmbientLightPass,
  clampAmbientParams,
  type AmbientParams,
} from './ambient-light';
import { qualityFor } from './quality';
import type { QualityProfile } from './quality';
import { parseCountrySet, pointInCountry } from './geo-data';
import type { CountrySet } from './geo-data';
import {
  applyGeoVisibility,
  buildGeoLayers,
  createBorderSegments,
  createGridLayer,
  createSelectedBorder,
  type GeoLayers,
} from './geo-layers';
import {
  countryLabelCandidates,
  labelFontPx,
  referenceLabelCandidates,
  selectVisibleLabels,
  type LabelCandidate,
} from './geo-labels';
import { GeoLabelDomHost } from './geo-label-dom';
import { LABEL_FOV_DEG } from './geo-label-dom';
import {
  catalogCountryFrame,
  countryZoomDistance,
  type NavLevel,
} from '../core/nav-level';
import { VideoPreviewHost } from '../clips/video-preview-host';
import { reproducibleIds, mediaFor } from '../data/media-manifest.data';
import { getDestino, destinosByPais } from '../data/catalogo';
import { latLngToVec3 as geoVec3 } from '../core/geo';

export type AtlasEngineEvent =
  | { type: 'ready' }
  | { type: 'context-lost' }
  | { type: 'context-restored' }
  | { type: 'webgl-unavailable' }
  | { type: 'error'; message: string }
  | { type: 'country-selected'; nameEs: string; iso: string | null }
  | { type: 'country-cleared' }
  /** Fase 2: nivel PAÍS alcanzado (doble clic o vía búsqueda/lista). */
  | { type: 'nav-country-entered'; nameEs: string; iso: string | null }
  /** Fase 2: regreso al nivel MUNDO. */
  | { type: 'nav-world-entered' }
  | { type: 'video-preview'; destinoId: number; visible: boolean }
  | { type: 'video-select'; destinoId: number }
  | { type: 'destination-selected'; destinoId: number }
  | { type: 'destination-cleared' }
  /** K-7/H-21: el motor cambió de perfil por reevaluación en caliente. */
  | { type: 'tier-changed'; tier: PerfTier };

export interface EngineMountOptions {
  tier: PerfTier;
  /** Con movimiento reducido se desactiva la inercia de la cámara. */
  reducedMotion?: boolean;
  onEvent?: (event: AtlasEngineEvent) => void;
}

/** Error tipado para que el puente distinga «sin WebGL» de un fallo real. */
export class WebglUnavailableError extends Error {
  constructor() {
    super('WebGL no disponible');
    this.name = 'WebglUnavailableError';
  }
}

const TEXTURES: Record<string, { day: string; night: string; clouds: string }> = {
  T0: {
    day: 'media/atlas/texturas/earth-day-3840.jpg',
    night: 'media/atlas/texturas/earth-night-3840.jpg',
    clouds: 'media/atlas/texturas/earth-clouds-2048.jpg',
  },
  T1: {
    day: 'media/atlas/texturas/earth-day-3840.jpg',
    night: 'media/atlas/texturas/earth-night-3840.jpg',
    clouds: 'media/atlas/texturas/earth-clouds-2048.jpg',
  },
  T2: {
    day: 'media/atlas/texturas/earth-day-1280.jpg',
    night: 'media/atlas/texturas/earth-night-3840.jpg',
    clouds: 'media/atlas/texturas/earth-clouds-2048.jpg',
  },
  T3: {
    day: 'media/atlas/texturas/earth-day-1280.jpg',
    night: 'media/atlas/texturas/earth-night-3840.jpg',
    clouds: '',
  },
};

function geoDataUrl(detail: '10m' | '50m'): string {
  return detail === '10m' ? 'media/atlas/geo/countries-10m.json' : 'media/atlas/geo/countries-50m.json';
}

const CLOUD_MAX_OPACITY = 0.45;
const CLOUD_FADE_SPEED = 0.08;

/**
 * Motor del globo. Clase plana, sin Angular.
 * Un montaje = un renderer = un bucle. `dispose()` libera todo.
 * La escena se dibuja a un objetivo HDR y el pase final hace ACES + bloom.
 */
export class AtlasEngine {
  private container: HTMLElement | null = null;
  private renderer: WebGLRenderer | null = null;
  private camera: PerspectiveCamera | null = null;
  private controls: PlanetControls | null = null;
  private sceneRoot: ReturnType<typeof buildGlobeScene> | null = null;
  private post: AtlasPost | null = null;
  private registry = new ResourceRegistry();
  /**
   * Recursos de la escena del globo (cielo, esfera, nubes, halo y atmósfera).
   * Se separan del registro de vida del montaje (día/noche/nubes, capas
   * geográficas, etiquetas y post-proceso) para poder liberarlos cuando el
   * perfil cambia y la escena se reconstruye, sin tocar los recursos que se
   * comparten entre reconstrucciones (H-21).
   */
  private readonly sceneRegistry = new ResourceRegistry();
  private frame: FrameHandle | null = null;
  private observer: ResizeObserver | null = null;
  private readonly onWindowResize = (): void => this.resize();
  private dayTexture: Texture | null = null;
  private nightTexture: Texture | null = null;
  private cloudTexture: Texture | null = null;
  private sunDir: Vec3 = { ...DEFAULT_SUN_DIR };
  private tier: PerfTier = 'T1';
  private quality: QualityProfile = qualityFor('T1');
  private onEvent?: (event: AtlasEngineEvent) => void;
  private active = true;
  private dirty = true;
  private disposed = false;
  private lost = false;
  private readonly canvasHandlers = {
    lost: (e: Event) => this.handleContextLost(e),
    restored: () => this.handleContextRestored(),
  };

  // --- Misión 10.2: estado geográfico ---
  private geoState: GeoLayerState | null = null;
  private geoLayers: GeoLayers | null = null;
  private geoGroup: Group | null = null;
  private countries: CountrySet | null = null;
  private labelSprites: GeoLabelDomHost | null = null;
  private labelSelection = '';
  private cloudTargetOpacity = CLOUD_MAX_OPACITY;
  private cloudCurrentOpacity = CLOUD_MAX_OPACITY;
  private lastTickMs = 0;
  private cloudsWanted = true;
  private selectedCountry: { nameEs: string; iso: string | null } | null = null;
  private pickDownX = -1;
  private pickDownY = -1;
  // --- Misión de vídeos por regiones: ventanas sobre el globo ---
  private videoHost: VideoPreviewHost | null = null;
  private videoVisibleIds = new Set<number>();
  private videoKey = '';
  private videoFocusId: number | null = null;
  /** Fase 1: destino seleccionado por búsqueda/panel (no abre el vídeo). */
  private selectedDestinoId: number | null = null;
  private savedCamera: ReturnType<PlanetControls['snapshot']> | null = null;

  // --- Fase 2: navegación jerárquica MUNDO → PAÍS ---
  private navLevel: NavLevel = 'world';
  private navCountry: { nameEs: string; iso: string | null } | null = null;
  /** Cámara del mundo guardada al entrar en un país (para el regreso). */
  private navWorldCamera: ReturnType<PlanetControls['snapshot']> | null = null;
  /** Cámara del país guardada al enfocar un destino (Destino → País). */
  private navCountryCamera: ReturnType<PlanetControls['snapshot']> | null = null;
  /** Mientras dura el acercamiento cinematográfico no se acepta otro doble clic. */
  private navAnimating = false;
  private navAnimStartMs = 0;
  private navAnimDurationMs = 1400;
  private navLastDblClickMs = 0;
  private navLastDblClickX = -1;
  private navLastDblClickY = -1;
  private navLastDblCountry: string | null = null;
  private readonly onPointerDownForPick = (event: PointerEvent): void => {
    this.pickDownX = event.clientX;
    this.pickDownY = event.clientY;
  };
  private readonly onPickUp = (event: PointerEvent): void => {
    this.handlePick(event);
  };

  /** Crea el renderer, la escena y el pipeline. Lanza `WebglUnavailableError` si no hay WebGL. */
  mount(container: HTMLElement, opts: EngineMountOptions): void {
    if (this.renderer) return; // un solo renderer por instancia
    this.container = container;
    this.tier = opts.tier;
    this.reducedMotion = !!opts.reducedMotion;
    this.quality = qualityFor(opts.tier);
    this.onEvent = opts.onEvent;

    try {
      this.renderer = new WebGLRenderer({
        // El MSAA vive en el objetivo HDR (el del canvas no aplica a un RT).
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      this.renderer = null;
      throw new WebglUnavailableError();
    }

    const renderer = this.renderer;
    renderer.outputColorSpace = SRGBColorSpace;
    // Sin tone mapping de Three: el pase final del pipeline lo hace (ACES).
    renderer.toneMapping = NoToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.pixelRatioCap));
    renderer.domElement.className = 'atlas-canvas';
    renderer.domElement.style.cssText =
      'display:block;width:100%;height:100%;touch-action:none;outline:none;';
    this.applyCanvasEdgeMask(renderer.domElement);
    container.appendChild(renderer.domElement);

    renderer.domElement.addEventListener('webglcontextlost', this.canvasHandlers.lost);
    renderer.domElement.addEventListener('webglcontextrestored', this.canvasHandlers.restored);
    renderer.domElement.addEventListener('pointerdown', this.onPointerDownForPick);
    renderer.domElement.addEventListener('pointerup', this.onPickUp);

    this.post = new AtlasPost(renderer, this.registry, {
      bloom: this.quality.bloom,
      bloomScale: this.quality.bloomScale,
      samples: this.quality.samples,
    });

    // near pequeño y adaptado al acercamiento mínimo (1.18): sin clipping de
    // la superficie al acercar (a 1.18 quedan 0.18 de margen; near 0.02 sobra).
    this.camera = new PerspectiveCamera(LABEL_FOV_DEG, 1, 0.02, 100);
    this.camera.position.set(0, 0.35, 2.6);

    this.controls = new PlanetControls(this.camera, renderer.domElement, {
      damping: !opts.reducedMotion,
    });

    this.loadTextures();
    this.loadGeoData();

    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(() => this.resize());
      this.observer.observe(container);
    }
    window.addEventListener('resize', this.onWindowResize);
    this.resize();
  }

  private immersiveSuspended = false;
  private reducedMotion = false;
  // --- Iluminación ambiental del visor inmersivo (dic. 2026) ---
  private ambient: AmbientLightPass | null = null;
  private ambientHost: HTMLElement | null = null;
  private ambientHome: HTMLElement | null = null;
  private ambientParams: AmbientParams = { ...AMBIENT_DEFAULTS };
  private ambientOpacity = 0;

  /**
   * Suspensión inmersiva (C-01): con la capa a pantalla completa, el globo
   * no debe competir por la GPU ni por los decodificadores. Al activar:
   * libera las ventanas de vista previa, oculta el canvas (sin pintarlo)
   * y detiene el renderizado del bucle único. Al desactivar, restaura el
   * canvas y las ventanas vuelven en la siguiente pasada del bucle.
   * La cámara guardada se restaura por separado (`restoreCamera`).
   */
  setImmersiveActive(active: boolean): void {
    this.immersiveSuspended = active;
    const canvas = this.renderer?.domElement;
    // Con la luz ambiental conectada (tras arrancar el vídeo), el canvas
    // sigue visible: es el fondo del visor. Mientras no haya luz, se oculta
    // como siempre para no interferir con el arranque de HLS (C-01).
    if (canvas) canvas.style.visibility = active && !this.ambient ? 'hidden' : '';
    if (active) {
      this.releaseAllVideoWindows();
    } else {
      this.videoKey = '';
      this.dirty = true;
    }
  }

  /** Pausa o reanuda el renderizado (pestaña oculta o Atlas no visible). */
  setActive(active: boolean): void {
    this.active = active;
    this.dirty = true;
    // Al pausar se liberan las ventanas de vídeo: no decodifica nada en segundo plano.
    if (!active) this.releaseAllVideoWindows();
    else this.videoKey = '';
  }

  // --- Fase 2: navegación jerárquica MUNDO → PAÍS → DESTINOS ---

  /**
   * Entra al nivel país: guarda la cámara del mundo (si venía de ahí),
   * selecciona el país, retira la selección de destino previa y acerca la
   * cámara mostrando el territorio. Sin segundo bucle: `focusOn` escribe
   * objetivos y el `update()` único anima. Mientras dura la animación no
   * se acepta otro doble clic (`handlePick`), con lo que no se selecciona
   * otro país por accidente ni se atraviesa el planeta.
   */
  enterCountry(pais: string): void {
    if (!pais) return;
    if (
      this.navLevel === 'country' &&
      this.navCountry?.nameEs === pais &&
      !this.navAnimating
    ) {
      this.dirty = true;
      return;
    }
    const feature =
      this.countries?.features.find((f) => f.nameEs === pais) ?? null;
    const destinosPais = destinosByPais(pais);
    if (!feature && destinosPais.length === 0) return;
    if (this.navLevel === 'world') {
      this.navWorldCamera = this.controls?.snapshot() ?? null;
    }
    this.navLevel = 'country';
    this.navCountry = { nameEs: pais, iso: feature?.iso ?? null };
    if (this.selectedDestinoId !== null) this.clearDestinationSelection();
    this.setSelection(pais, feature?.iso ?? null);
    this.videoFocusId = null;
    this.videoKey = '';
    this.navAnimating = true;
    this.navAnimStartMs = performance.now();
    this.navAnimDurationMs = this.reducedMotion ? 0 : 1400;
    if (!this.reducedMotion) {
      window.setTimeout(() => {
        this.navAnimating = false;
        this.dirty = true;
      }, this.navAnimDurationMs + 100);
    } else {
      this.navAnimating = false;
    }
    if (this.controls) {
      const frame = feature
        ? {
            lat: feature.labelLat,
            lng: feature.labelLng,
            distance: countryZoomDistance(feature),
          }
        : catalogCountryFrame(destinosPais);
      if (frame) {
        this.controls.focusOn(geoVec3(frame.lat, frame.lng, 1), frame.distance);
      }
    }
    this.labelSelection = '__force__';
    this.dirty = true;
    this.emit({
      type: 'nav-country-entered',
      nameEs: pais,
      iso: feature?.iso ?? null,
    });
  }

  /**
   * Sale del nivel país: alejamiento cinematográfico inverso hasta la vista
   * mundial completa. No conserva el zoom del territorio: la cámara se lleva
   * a la pose mundial canónica (yaw 0.35, pitch 0.12, distancia 3.1) por el
   * camino corto, con la misma duración cinematográfica de la entrada (1400 ms)
   * y bloqueo de clics mientras dura. Idempotente: cada salida fuerza la pose
   * mundial, sin acumular errores en entradas/salidas repetidas.
   */
  exitToWorld(): void {
    this.navLevel = 'world';
    this.navCountry = null;
    this.navCountryCamera = null;
    if (this.selectedDestinoId !== null) this.clearDestinationSelection();
    this.videoFocusId = null;
    this.videoKey = '';
    this.navAnimating = true;
    this.navAnimStartMs = performance.now();
    this.navAnimDurationMs = this.reducedMotion ? 0 : 1400;
    if (!this.reducedMotion) {
      window.setTimeout(() => {
        this.navAnimating = false;
        this.dirty = true;
      }, this.navAnimDurationMs + 100);
    } else {
      this.navAnimating = false;
    }
    if (this.controls) {
      // Pose mundial canónica: yaw 0.35, pitch 0.12 y la distancia de encaje
      // del aspecto actual (2,892 en horizontal; hasta ~4,675 en vertical).
      // Antes se fijaba 2.6: al volver al mundo en vertical el planeta volvía
      // a desbordar el canvas que la corrección H-02 acababa de encajar.
      const yaw = 0.35;
      const pitch = 0.12;
      const dir = {
        x: Math.sin(yaw) * Math.cos(pitch),
        y: Math.sin(pitch),
        z: Math.cos(yaw) * Math.cos(pitch),
      };
      this.controls.focusOn(dir, this.controls.getFitDistance());
    }
    this.navWorldCamera = null;
    this.labelSelection = '__force__';
    this.dirty = true;
    this.emit({ type: 'nav-world-entered' });
  }

  /** Diagnóstico del nivel jerárquico (auditoría de Fase 2). */
  navDiagnostics(): {
    level: NavLevel;
    country: string | null;
    destinoIds: number[];
    animating: boolean;
  } {
    const pais = this.navCountry?.nameEs ?? null;
    return {
      level: this.navLevel,
      country: pais,
      destinoIds: pais ? destinosByPais(pais).map((d) => d.id) : [],
      animating: this.navAnimating,
    };
  }

  /**
   * Foco de cámara hacia un destino con vídeo (misión de vídeos por regiones).
   * La animación la consume el bucle único (`PlanetControls.update()`); aquí
   * no se crea ningún loop nuevo. Marca el destino como prioritaria.
   */
  focusDestination(destinoId: number): void {
    const destino = getDestino(destinoId);
    if (!destino || !this.controls) return;
    // Fase 2: enfocar un destino entra en su país (MUNDO → PAÍS → DESTINO)
    // y guarda la cámara del país para poder regresar a ella.
    if (this.navLevel === 'country' && this.navCountry?.nameEs === destino.pais) {
      if (!this.navCountryCamera) {
        this.navCountryCamera = this.controls.snapshot();
      }
    } else {
      this.enterCountry(destino.pais);
    }
    const dir = geoVec3(destino.lat, destino.lon, 1);
    this.controls.focusOn(dir);
    this.claimSelection(destino.id);
    this.videoFocusId = destinoId;
    this.videoKey = '';
    this.dirty = true;
  }

  /**
   * Fase 1: selecciona un destino sin abrir su vídeo.
   * Deja un marcador DOM en su posición real, prioriza su ventana si existe
   * y sube la prioridad de su país en las etiquetas. La alternativa de
   * destacar solo en la interfaz se descartó: el marcador debe seguir a la
   * cámara en el bucle único existente.
   */
  selectDestination(destinoId: number): void {
    const destino = getDestino(destinoId);
    if (!destino) return;
    if (this.navLevel !== 'country' || this.navCountry?.nameEs !== destino.pais) {
      this.enterCountry(destino.pais);
    }
    this.claimSelection(destino.id);
    this.videoFocusId = destinoId;
    this.videoKey = '';
    this.labelSelection = '__force__';
    this.dirty = true;
    this.emit({ type: 'destination-selected', destinoId });
  }

  /** Quita la selección de destino (Fase 1). No toca la cámara. */
  clearDestinationSelection(): void {
    if (this.selectedDestinoId === null) return;
    this.selectedDestinoId = null;
    this.labelSprites?.clearDestinationMarker();
    this.labelSelection = '__force__';
    this.videoKey = '';
    this.dirty = true;
    this.emit({ type: 'destination-cleared' });
  }

  private claimSelection(destinoId: number): void {
    this.selectedDestinoId = destinoId;
    const destino = getDestino(destinoId);
    // La etiqueta del país del destino sube de prioridad sin apagar las demás.
    if (destino && this.countries) {
      const feature = this.countries.features.find((f) => f.nameEs === destino.pais);
      if (feature) {
        this.selectedCountry = { nameEs: feature.nameEs, iso: feature.iso };
        this.rebuildSelectedBorder();
      } else {
        this.selectedCountry = null;
      }
    }
    this.labelSelection = '__force__';
  }

  /**
   * Guarda la cámara antes del viaje inmersivo y la restaura al salir
   * (H-05). Solo objetivos de cámara: el bucle único anima ambos caminos.
   */
  saveCamera(): void {
    this.savedCamera = this.controls?.snapshot() ?? null;
  }

  restoreCamera(): void {
    if (this.savedCamera && this.controls) {
      this.savedCamera = { ...this.savedCamera };
      this.controls.restore(this.savedCamera);
      this.savedCamera = null;
    }
    this.dirty = true;
  }

  /** Ajusta el foco a una distancia deseada (viaje cinemático). */
  focusDestinationAt(destinoId: number, distance: number): void {
    const destino = getDestino(destinoId);
    if (!destino || !this.controls) return;
    const dir = geoVec3(destino.lat, destino.lon, 1);
    this.controls.focusOn(dir, distance);
    this.videoFocusId = destinoId;
    this.videoKey = '';
    this.dirty = true;
  }

  /** Diagnóstico de ventanas de vídeo (auditoría: máximo 2 decodificadores). */
  videoDiagnostics(): { activeDecoders: number; domElements: number; playing: number } {
    return this.videoHost?.diagnostics() ?? { activeDecoders: 0, domElements: 0, playing: 0 };
  }

  /** Libera todas las ventanas de vídeo y sus decodificadores. */
  releaseAllVideoWindows(): void {
    this.videoHost?.releaseAll();
    for (const id of this.videoVisibleIds) this.emit({ type: 'video-preview', destinoId: id, visible: false });
    this.videoVisibleIds.clear();
    this.videoKey = '';
  }

  /**
   * Coloca las ventanas circulares de los destinos reproducibles visibles.
   * Se recalcula en el bucle único del motor (mismo criterio que las
   * etiquetas): solo cortesía cuando gira/acerca la cámara, el tamaño cambia
   * o el foco cambia. Nunca carga vídeos al entrar: solo los visibles.
   */
  private updateVideoWindows(): void {
    if (!this.controls || !this.camera || !this.container) return;
    // Fase 2: en la vista MUNDO no hay círculos ni marcadores turísticos.
    // Solo dentro de un PAÍS aparecen las ventanas de ese país (abajo se
    // filtra por `pais`); nunca se crean decodificadores extra.
    if (this.navLevel !== 'country' || !this.navCountry) {
      if (this.videoVisibleIds.size > 0 || this.videoHost) {
        this.releaseAllVideoWindows();
        this.videoHost?.syncPlacements([], null);
        // En el nivel mundial no existe ningún host de ventanas turísticas:
        // se descarta la referencia para que no queden decodificadores ni
        // elementos huérfanos sobre el globo.
        this.videoHost = null;
      }
      this.labelSprites?.clearDestinationMarker();
      return;
    }
    const paisActual = this.navCountry.nameEs;
    // Misión inmersiva (H-06): T3 (móvil) muestra las ventanas con el
    // presupuesto mínimo (1); nunca cero. El límite lo impone el host con
    // MAX_PREVIEW_SLOTS y el orden por prioridad de los placements.
    const slotCap = this.tier === 'T3' ? 1 : 2;
    const ids = reproducibleIds();
    if (ids.length === 0) {
      if (this.videoHost) this.releaseAllVideoWindows();
      return;
    }
    const viewDir = this.controls.getViewDirection();
    const distance = this.controls.getDistance();
    const qw = Math.round(viewDir.x * 40) / 40;
    const qh = Math.round(viewDir.y * 40) / 40;
    const qd = Math.round(viewDir.z * 40) / 40;
    const rounded = Math.round(distance * 20) / 20;
    const key = `${rounded}|${qw},${qh},${qd}|${this.videoFocusId ?? ''}|${this.selectedDestinoId ?? ''}|${this.navLevel}|${paisActual}`;
    if (this.videoKey === key) return;
    this.videoKey = key;

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const camera = this.camera;
    const placements: { destinoId: number; centerPx: { x: number; y: number }; sizePx: number; priority: number }[] = [];
    for (const id of ids) {
      const destino = getDestino(id);
      const media = mediaFor(id);
      if (!destino || !media?.loopUrl) continue;
      // Fase 2: filtrado exclusivo por país (coordenadas oficiales del catálogo).
      if (destino.pais !== paisActual) continue;
      const p = geoVec3(destino.lat, destino.lon, 1);
      const facing = p.x * viewDir.x + p.y * viewDir.y + p.z * viewDir.z;
      if (facing < 0.25) continue;
      const v = new Vector3(p.x, p.y, p.z).project(camera);
      if (v.z > 1) continue;
      const x = ((v.x + 1) / 2) * width;
      const y = ((1 - v.y) / 2) * height;
      if (x < -160 || y < -160 || x > width + 160 || y > height + 160) continue;
      // Tamaño en pantalla: crece al acercar, acotado para no tapar el globo.
      const size = Math.max(72, Math.min(220, 900 / Math.max(1.18, distance)));
      // Fase 1: el destino seleccionado nunca compite en igualdad; su
      // ventana, si existe, va primera sin crear decodificadores extra.
      const priority = id === this.videoFocusId || id === this.selectedDestinoId ? 0 : 1 + (1 - facing);
      placements.push({ destinoId: id, centerPx: { x, y }, sizePx: size, priority });
    }
    placements.sort((a, b) => a.priority - b.priority);
    // Separación mínima entre discos (H-01/misión inmersiva): los destinos
    // cercanos no deben solaparse; si dos centros quedan a menos del
    // diámetro, el de menor prioridad se desplaza lo justo en pantalla para
    // seguir siendo distinguible y clicable sin tapar al focado.
    const kept: typeof placements = [];
    for (const p of placements) {
      let cx = p.centerPx.x;
      let cy = p.centerPx.y;
      for (const q of kept) {
        const minDist = (p.sizePx + q.sizePx) / 2 + 8;
        const dx = cx - q.centerPx.x;
        const dy = cy - q.centerPx.y;
        const dist = Math.hypot(dx, dy);
        if (dist < minDist) {
          const ang = Math.atan2(dy || 1, dx || 1);
          cx = q.centerPx.x + Math.cos(ang) * minDist;
          cy = q.centerPx.y + Math.sin(ang) * minDist;
        }
      }
      kept.push({ ...p, centerPx: { x: cx, y: cy } });
    }
    const nextVisible = new Set(kept.slice(0, slotCap).map((p) => p.destinoId));
    for (const id of nextVisible) {
      if (!this.videoVisibleIds.has(id)) this.emit({ type: 'video-preview', destinoId: id, visible: true });
    }
    for (const id of this.videoVisibleIds) {
      if (!nextVisible.has(id)) this.emit({ type: 'video-preview', destinoId: id, visible: false });
    }
    this.videoVisibleIds = nextVisible;
    if (!this.videoHost) {
      this.videoHost = new VideoPreviewHost(this.container, (id) => {
        this.emit({ type: 'video-select', destinoId: id });
      });
    }
    const focusedId = this.selectedDestinoId ?? this.videoFocusId;
    this.videoHost.syncPlacements(kept, focusedId);
  }

  /** Evento de selección de una ventana circular (clic/teclado). */
  emitVideoSelect(destinoId: number): void {
    this.emit({ type: 'video-select', destinoId });
  }

  /**
   * Vector solar unitario en los ejes del globo (contrato §4: `setSimTime`).
   * Solo escribe uniforms; no hay astronomía en el shader.
   */
  setSunDirection(direction: Vec3): void {
    this.sunDir = { ...direction };
    if (this.sceneRoot) {
      applySunDirection(
        this.sceneRoot.surfaceMaterial,
        this.sceneRoot.atmosphereMaterial,
        direction,
        { glow: this.sceneRoot.glowMaterial, clouds: this.sceneRoot.cloudMaterial }
      );
      this.dirty = true;
    }
  }

  /**
   * Aplica el estado geográfico (10.2 §6). Sin reconstruir el motor ni la
   * escena: visibilidad de capas, opacidad de nubes y grilla bajo demanda.
   */
  setGeoState(input: GeoLayerState): void {
    // Regla permanente: los nombres de países no se apagan, ni por preset ni
    // por perfil (T3 incluido). Se repone antes de guardar cualquier copia.
    const state = normalizeGeoState(input);
    this.geoState = { ...state };
    this.cloudsWanted = state.clouds;
    this.cloudTargetOpacity = state.clouds ? CLOUD_MAX_OPACITY : 0;
    if (this.sceneRoot?.cloudMesh) {
      this.sceneRoot.cloudMesh.visible = state.clouds || this.cloudCurrentOpacity > 0.001;
    }
    if (this.geoLayers) {
      applyGeoVisibility(this.geoLayers, state);
      this.ensureGridLayer(state);
      if (this.countries && !this.geoLayers.borders && this.quality.borderDetail) {
        const borders = createBorderSegments(this.registry, this.countries);
        this.geoLayers.borders = borders;
        this.geoLayers.group.add(borders);
        applyGeoVisibility(this.geoLayers, state);
      }
      if (this.labelSprites) {
        // Los nombres son permanentes: nunca se ocultan todos por estado.
        // Si el motor aún espera los datos de países, la selección se fuerza
        // cuando lleguen (loadGeoData) en vez de apagar las etiquetas.
        this.labelSelection = '__force__';
      }
      this.dirty = true;
    }
  }

  /** Quita la selección de país (resalte y aviso). Sin efecto si no hay ninguna. */
  clearCountry(): void {
    this.clearSelection();
  }

  /**
   * Conecta la iluminación ambiental del visor (una sola vez por apertura).
   * El canvas del motor se mueve DENTRO de la capa inmersiva y pasa a pintar
   * solo la luz; no se crea otro renderer ni otro bucle.
   */
  attachAmbient(host: HTMLElement, video: HTMLVideoElement): void {
    if (!this.renderer || !this.quality.ambient || this.disposed) return;
    if (!host || !video) return;
    this.detachAmbient();
    const canvas = this.renderer.domElement;
    this.ambientHome = this.container ?? canvas.parentElement;
    host.prepend(canvas);
    canvas.classList.add('atlas-canvas--ambient');
    this.clearCanvasEdgeMask(canvas);
    canvas.style.visibility = '';
    this.ambientHost = host;
    this.ambient = new AmbientLightPass(this.renderer, this.registry, video, {
      tier: this.tier,
      params: this.ambientParams,
    });
    this.ambient.setOpacity(this.ambientOpacity);
    this.syncAmbientSize();
  }

  /** Suelta la luz, devuelve el canvas a su sitio y libera sus recursos. */
  detachAmbient(): void {
    if (!this.ambient && !this.ambientHost) return;
    this.ambient?.dispose();
    this.ambient = null;
    const canvas = this.renderer?.domElement;
    if (canvas) {
      canvas.classList.remove('atlas-canvas--ambient');
      if (this.ambientHome && canvas.parentElement !== this.ambientHome) {
        this.ambientHome.prepend(canvas);
      }
      this.applyCanvasEdgeMask(canvas);
    }
    this.ambientHost = null;
    this.ambientHome = null;
    if (canvas) canvas.style.visibility = this.immersiveSuspended ? 'hidden' : '';
    this.resize();
    this.dirty = true;
  }

  /** El visor deja de poder mostrar luz (vídeo pausado, cierre o error). */
  setAmbientOpacity(value: number): void {
    this.ambientOpacity = Math.min(1, Math.max(0, value));
    this.ambient?.setOpacity(this.ambientOpacity);
    if (this.ambientOpacity > 0.001) this.dirty = true;
  }

  setAmbientParams(params: Partial<AmbientParams>): void {
    this.ambientParams = clampAmbientParams({ ...this.ambientParams, ...params });
    this.ambient?.setParams(this.ambientParams);
    this.dirty = true;
  }

  ambientDiagnostics(): { active: boolean; attached: boolean; opacity: number } {
    return { active: !!this.ambient, attached: !!this.ambientHost, opacity: this.ambientOpacity };
  }

  private syncAmbientSize(): void {
    if (!this.renderer || !this.ambientHost) return;
    const width = Math.max(1, this.ambientHost.clientWidth);
    const height = Math.max(1, this.ambientHost.clientHeight);
    // La luz está muy desenfocada: se pinta a media resolución y el CSS la
    // escala. Cuatro veces menos píxeles, sin diferencia visible.
    const ratio = Math.max(0.5, Math.min(window.devicePixelRatio || 1, this.quality.pixelRatioCap) * 0.5);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    const size = this.renderer.getDrawingBufferSize(new Vector2());
    this.ambient?.setSize(size.x, size.y);
  }

  /**
   * Funde el borde del Canvas hacia el abismo de la sección (H-01). La máscara
   * se aplica en línea porque el canvas se crea en tiempo de ejecución y no
   * recibe el atributo de encapsulado de Angular.
   */
  private applyCanvasEdgeMask(canvas: HTMLCanvasElement | null): void {
    if (!canvas) return;
    // Una sola capa: Chrome ignora la intersección de dos degradados y deja
    // sin fundir el eje vertical. La máscara radial funde los cuatro bordes.
    // H-02: el encuadre adaptativo lleva el disco al 96 % del lado corto del
    // canvas; con el fundido anterior (76→92 %) el limbo superior e inferior
    // quedaba dentro de la banda transparente y los casquetes se apagaban.
    // Con 97→100 % solo se funde el 3 % exterior del canvas: el borde
    // rectangular sigue invisible (el cielo en el borde ya es el abismo de la
    // sección) y el disco conserva su limbo completo.
    const edge = 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 97%, transparent 100%)';
    canvas.style.setProperty('mask-image', edge);
    canvas.style.setProperty('-webkit-mask-image', edge);
  }

  /** La luz ambiental ocupa toda la capa inmersiva: sin fundido de borde. */
  private clearCanvasEdgeMask(canvas: HTMLCanvasElement | null): void {
    if (!canvas) return;
    for (const prop of [
      'mask-image',
      'mask-composite',
      '-webkit-mask-image',
      '-webkit-mask-composite',
    ]) {
      canvas.style.removeProperty(prop);
    }
  }

  /** Ajusta cámara y renderer al tamaño real del contenedor. */
  resize(): void {
    if (!this.renderer || !this.camera || !this.container) return;
    if (this.ambientHost) {
      // En inmersión manda el tamaño del visor, no el del escenario.
      this.syncAmbientSize();
      return;
    }
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    // H-21: reevaluar el perfil con histéresis. Solo se reconstruye la escena
    // si el tier cambia de forma estable (ver maybeReevaluateTier). No se
    // pierde la cámara, el nivel de navegación ni la selección de destino.
    this.maybeReevaluateTier(width);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.pixelRatioCap));
    this.renderer.setSize(width, height, false);
    this.syncPostSize();
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    // Encuadre por aspecto y, si la hoja inferior está abierta, por la franja
    // que reserva: el planeta queda entero por encima de la hoja.
    this.controls?.setViewport(width, height, this.bottomInsetPx);
    this.labelSelection = '__force__';
    this.dirty = true;
  }

  /** Franja inferior reservada en el último resize (px CSS). */
  private bottomInsetPx = 0;

  /**
   * Reserva una franja inferior del canvas (hoja inferior abierta en móvil o
   * tablet vertical) para que el planeta se reencuadre por encima de ella.
   * El cambio es suave: lo interpola el bucle único vía `controls.update()`.
   * Con 0 se restaura exactamente el encuadre anterior.
   */
  setBottomInset(insetPx: number): void {
    const px = Math.max(0, Number.isFinite(insetPx) ? insetPx : 0);
    if (px === this.bottomInsetPx) return;
    this.bottomInsetPx = px;
    this.controls?.setBottomInset(px);
    this.labelSelection = '__force__';
    this.dirty = true;
  }

  /** Diagnóstico del encuadre (auditoría de la hoja inferior). */
  frameDiagnostics(): { bottomInset: number; fitDistance: number; viewOffset: boolean } {
    return {
      bottomInset: this.bottomInsetPx,
      fitDistance: this.controls?.getFitDistance() ?? 0,
      viewOffset: !!(this.camera?.view && this.camera.view.enabled),
    };
  }

  // --- H-21: reevaluación de perfil en resize con histéresis ---
  private pendingTierCandidate: PerfTier | null = null;
  private pendingTierSince = 0;
  private pendingTierTimer: ReturnType<typeof setTimeout> | null = null;
  /** -Infinity: el primer cambio no espera cooldown desde la carga. */
  private lastTierChangeMs = -Infinity;
  private static readonly TIER_STABILITY_MS = 500;
  private static readonly TIER_COOLDOWN_MS = 60000;
  static readonly TIER_HYSTERESIS_PX = 40;

  private tierIndex(t: PerfTier): number {
    return (['T0', 'T1', 'T2', 'T3'] as const).indexOf(t);
  }

  /** Tier candidato con banda de histéresis de 40 px. */
  private computeTierCandidate(width: number): PerfTier {
    const cores = (typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : 0) || 4;
    const raw = resolvePerfTier(width, cores);
    if (raw === this.tier) return raw;
    const rawIdx = this.tierIndex(raw);
    const curIdx = this.tierIndex(this.tier);
    if (rawIdx > curIdx) {
      // Bajada: solo si el ancho + margen sigue por debajo del umbral.
      if (resolvePerfTier(width + AtlasEngine.TIER_HYSTERESIS_PX, cores) !== raw) return this.tier;
    } else {
      // Subida: solo si el ancho - margen sigue por encima del umbral.
      if (resolvePerfTier(width - AtlasEngine.TIER_HYSTERESIS_PX, cores) !== raw) return this.tier;
    }
    return raw;
  }

  private maybeReevaluateTier(width: number): void {
    if (this.navAnimating) return;
    const candidate = this.computeTierCandidate(width);
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (candidate === this.tier) {
      this.clearPendingTier();
      return;
    }
    if (this.pendingTierCandidate !== candidate) {
      this.pendingTierCandidate = candidate;
      this.pendingTierSince = now;
      this.schedulePendingTier();
      return;
    }
    this.tryApplyPendingTier(now);
  }

  /**
   * Un cambio de resolución u orientación suele producir un solo resize: la
   * comprobación de estabilidad se programa con temporizador para que el
   * candidato se aplique sin depender de que llegue otro resize.
   */
  private schedulePendingTier(delayMs = AtlasEngine.TIER_STABILITY_MS): void {
    if (this.pendingTierTimer !== null) clearTimeout(this.pendingTierTimer);
    this.pendingTierTimer = setTimeout(() => {
      this.pendingTierTimer = null;
      if (this.disposed) return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this.tryApplyPendingTier(now);
    }, Math.max(0, Math.ceil(delayMs)));
  }

  private clearPendingTier(): void {
    this.pendingTierCandidate = null;
    if (this.pendingTierTimer !== null) {
      clearTimeout(this.pendingTierTimer);
      this.pendingTierTimer = null;
    }
  }

  private tryApplyPendingTier(now: number): void {
    const candidate = this.pendingTierCandidate;
    if (!candidate) return;
    if (candidate === this.tier) {
      this.clearPendingTier();
      return;
    }
    if (this.navAnimating) {
      this.schedulePendingTier();
      return;
    }
    const faltaEstabilidad = AtlasEngine.TIER_STABILITY_MS - (now - this.pendingTierSince);
    if (faltaEstabilidad > 0) {
      this.schedulePendingTier(faltaEstabilidad);
      return;
    }
    const faltaCooldown = AtlasEngine.TIER_COOLDOWN_MS - (now - this.lastTierChangeMs);
    if (faltaCooldown > 0) {
      this.schedulePendingTier(faltaCooldown);
      return;
    }
    this.clearPendingTier();
    this.lastTierChangeMs = now;
    this.applyTierChange(candidate);
  }

  private applyTierChange(newTier: PerfTier): void {
    if (!this.renderer) return;
    const camSnap = this.controls?.snapshot() ?? null;
    try { this.post?.dispose(); } catch { /* inocuo */ }
    this.tier = newTier;
    this.quality = qualityFor(newTier);
    this.emit({ type: 'tier-changed', tier: newTier });
    this.post = new AtlasPost(this.renderer, this.registry, {
      bloom: this.quality.bloom,
      bloomScale: this.quality.bloomScale,
      samples: this.quality.samples,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.pixelRatioCap));
    // Libera la escena anterior ANTES de construir la nueva: sin esto, cada
    // cambio de perfil dejaba en GPU el cielo, la esfera, la atmósfera y el
    // resplandor anteriores (geometrías y materiales huérfanos acumulados).
    // Solo se libera el registro de escena; las texturas y las capas
    // geográficas se reutilizan en la escena nueva.
    this.sceneRegistry.disposeAll();
    this.buildScene();
    if (camSnap && this.controls) this.controls.restore(camSnap);
    this.dirty = true;
  }

  /** Destruye todo: bucle, listeners, controles, GPU y canvas. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.clearPendingTier();

    this.frame?.stop();
    this.frame = null;
    this.observer?.disconnect();
    this.observer = null;
    window.removeEventListener('resize', this.onWindowResize);

    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.canvasHandlers.lost);
      this.renderer.domElement.removeEventListener(
        'webglcontextrestored',
        this.canvasHandlers.restored
      );
      this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownForPick);
      this.renderer.domElement.removeEventListener('pointerup', this.onPickUp);
    }
    this.detachAmbient();
    this.controls?.dispose();
    this.controls = null;
    this.releaseAllVideoWindows();
    this.videoHost = null;

    this.disposeScene();

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer.domElement.remove();
    }
    this.renderer = null;
    this.post = null;
    this.camera = null;
    this.container = null;
    this.sceneRoot = null;
  }

  /** Carga día/noche/nubes. La escena aparece con el día; el resto entra al llegar. */
  private loadTextures(): void {
    if (!this.renderer) return;
    const loader = new TextureLoader();
    const urls = TEXTURES[this.tier] ?? TEXTURES['T1'];

    loader.load(
      urls.day,
      (texture) => {
        if (this.disposed || !this.renderer) {
          texture.dispose();
          return;
        }
        this.prepareTexture(texture);
        this.registry.track(texture);
        this.dayTexture = texture;
        this.buildScene();
        this.startLoop();
        this.emit({ type: 'ready' });
      },
      undefined,
      () => {
        if (this.disposed) return;
        this.emit({ type: 'error', message: 'No se pudo cargar la textura del planeta' });
      }
    );

    loader.load(
      urls.night,
      (texture) => {
        if (this.disposed || !this.renderer) {
          texture.dispose();
          return;
        }
        this.prepareTexture(texture);
        this.registry.track(texture);
        this.nightTexture = texture;
        if (this.sceneRoot) {
          this.sceneRoot.surfaceMaterial.uniforms['uNightMap'].value = texture;
          this.dirty = true;
        }
      },
      undefined,
      () => {
        if (this.disposed) return;
        // El globo sigue con día + terminador; solo faltan las luces de ciudades.
        this.emit({ type: 'error', message: 'No se pudo cargar la textura nocturna' });
      }
    );

    if (this.quality.clouds && urls.clouds) {
      loader.load(
        urls.clouds,
        (texture) => {
          if (this.disposed || !this.renderer) {
            texture.dispose();
            return;
          }
          this.prepareTexture(texture);
          this.registry.track(texture);
          this.cloudTexture = texture;
          if (this.sceneRoot && !this.sceneRoot.cloudMaterial) {
            // La escena ya existe sin nubes: se añade la capa sin reconstruirla.
            addCloudLayer(this.sceneRegistry, this.sceneRoot, texture, this.quality);
            applySunDirection(
              this.sceneRoot.surfaceMaterial,
              this.sceneRoot.atmosphereMaterial,
              this.sunDir,
              { glow: this.sceneRoot.glowMaterial, clouds: this.sceneRoot.cloudMaterial }
            );
            this.applyCloudOpacity();
            this.dirty = true;
          } else if (this.sceneRoot) {
            this.sceneRoot.cloudMaterial!.uniforms['uCloudMap'].value = texture;
            this.dirty = true;
          }
        },
        undefined,
        () => {
          /* Sin capa de nubes el globo sigue; no es un error visible. */
        }
      );
    }
  }

  /**
   * Carga diferida de los datos de países (10.2 §3). Sin API externa en tiempo
   * de ejecución: el JSON procesado vive en public/. Si falla, el globo sigue.
   */
  private loadGeoData(): void {
    const detail = this.quality.borderDetail;
    // T3 no dibuja fronteras (borderDetail null) pero sí carga los nombres:
    // se pide el conjunto ligero 50m solo para las etiquetas.
    if (!detail && !this.quality.labels) return;
    fetch(geoDataUrl(detail ?? '50m'))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((json) => {
        if (this.disposed) return;
        const set = parseCountrySet(json);
        if (!set) return;
        this.countries = set;
        if (this.sceneRoot && this.geoLayers && !this.geoLayers.borders) {
          const borders = createBorderSegments(this.registry, set);
          this.geoLayers.borders = borders;
          this.geoLayers.group.add(borders);
          if (this.geoState) applyGeoVisibility(this.geoLayers, this.geoState);
        }
        this.labelSelection = '__force__';
        this.dirty = true;
      })
      .catch(() => {
        /* Sin datos el globo sigue cinematográfico; la UI no se rompe. */
      });
  }

  private prepareTexture(texture: Texture): void {
    if (!this.renderer) return;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(
      this.quality.anisotropy,
      this.renderer.capabilities.getMaxAnisotropy()
    );
    // La u se desplaza 0,25 para alinear la textura con los ejes de geo.ts.
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
  }

  private buildScene(): void {
    if (!this.renderer || !this.dayTexture) return;
    this.sceneRoot = buildGlobeScene(this.sceneRegistry, {
      tier: this.tier,
      dayTexture: this.dayTexture,
      nightTexture: this.nightTexture ?? undefined,
      cloudTexture: this.cloudTexture ?? undefined,
      quality: this.quality,
    });
    applySunDirection(
      this.sceneRoot.surfaceMaterial,
      this.sceneRoot.atmosphereMaterial,
      this.sunDir,
      { glow: this.sceneRoot.glowMaterial, clouds: this.sceneRoot.cloudMaterial }
    );
    if (!this.geoLayers) {
      this.geoLayers = buildGeoLayers(this.registry, { borders: this.countries });
      this.geoGroup = this.geoLayers.group;
      this.sceneRoot.planet.add(this.geoGroup);
      this.labelSprites = new GeoLabelDomHost(this.container!, this.registry, this.sceneRoot.planet);
    } else {
      // Reutilizar capas geográficas y etiquetas al reconstruir la escena
      // (cambio de perfil en resize): se reengancha el grupo al nuevo planeta.
      // labelSprites no depende del planeta (su padre es solo referencia),
      // así que se conserva para no perder los elementos DOM existentes.
      if (this.geoGroup && this.geoGroup.parent) this.geoGroup.parent.remove(this.geoGroup);
      if (this.geoGroup) this.sceneRoot.planet.add(this.geoGroup);
    }
    if (this.geoState) this.setGeoState(this.geoState);
    this.applyCloudOpacity();
    this.dirty = true;
  }

  private ensureGridLayer(state: GeoLayerState): void {
    if (!this.geoLayers || !this.geoGroup) return;
    // La cuadrícula es parte de las líneas geográficas: sin el control
    // general encendido, ninguna línea (ni la grilla) queda visible.
    const wanted = state.lines && state.grid && this.quality.grid;
    if (!wanted) {
      if (this.geoLayers.gridGroup) this.geoLayers.gridGroup.visible = false;
      return;
    }
    const holder = this.geoLayers as GeoLayers & { _gridStep?: number };
    if (!this.geoLayers.gridGroup || holder._gridStep !== state.gridStep) {
      if (this.geoLayers.gridGroup) this.geoGroup.remove(this.geoLayers.gridGroup);
      const grid = createGridLayer(this.registry, state.gridStep);
      this.geoLayers.gridGroup = grid;
      holder._gridStep = state.gridStep;
      this.geoGroup.add(grid);
    }
    this.geoLayers.gridGroup.visible = true;
  }

  /** Lee el tamaño real del buffer y ajusta el pipeline. */
  private syncPostSize(): void {
    if (!this.renderer || !this.post) return;
    const size = this.renderer.getDrawingBufferSize(new Vector2());
    this.post.setSize(size.x, size.y);
  }

  private applyCloudOpacity(): void {
    const mat = this.sceneRoot?.cloudMaterial;
    const mesh = this.sceneRoot?.cloudMesh;
    if (mat) mat.uniforms['uOpacity'].value = this.cloudCurrentOpacity;
    if (mesh) mesh.visible = this.cloudCurrentOpacity > 0.001 || this.cloudsWanted;
  }

  private stepCloudFade(): boolean {
    const diff = this.cloudTargetOpacity - this.cloudCurrentOpacity;
    if (Math.abs(diff) < 0.002) {
      if (this.cloudCurrentOpacity !== this.cloudTargetOpacity) {
        this.cloudCurrentOpacity = this.cloudTargetOpacity;
        this.applyCloudOpacity();
      }
      return false;
    }
    this.cloudCurrentOpacity += Math.sign(diff) * Math.min(CLOUD_FADE_SPEED, Math.abs(diff));
    this.applyCloudOpacity();
    this.dirty = true;
    return true;
  }

  private startLoop(): void {
    if (this.frame) return;
    this.frame = addFrameTask(() => this.tick());
  }

  private tick(): void {
    if (this.disposed || this.lost || !this.active) return;
    if (this.immersiveSuspended) {
      // El globo está suspendido, pero la luz ambiental sigue en el mismo
      // bucle. Si no hay luz o el vídeo no aporta, no se dibuja nada.
      if (this.ambient) {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        this.ambient.render(now);
      }
      return;
    }
    if (!this.renderer || !this.camera || !this.sceneRoot || !this.controls || !this.post) return;

    const now = performance.now();
    const dt = this.lastTickMs ? now - this.lastTickMs : 16.667;
    this.lastTickMs = now;
    const changed = this.controls.update();
    // Animación de nubes (aprobada Fase 3B): rotación lenta en T0/T1.
    const cloudMat = this.sceneRoot?.cloudMaterial;
    if (
      cloudMat &&
      (this.tier === 'T0' || this.tier === 'T1') &&
      !this.reducedMotion
    ) {
      const speed = 0.0004; // rad/frame a 60 fps
      cloudMat.uniforms['uLngOffset'].value += speed * (dt / 16.667);
      this.dirty = true;
    }
    const fading = this.stepCloudFade();
    // Las ventanas se colocan ANTES que las etiquetas: en el mismo fotograma
    // las etiquetas ya conocen los círculos visibles y pueden evitarlos en
    // vez de esperar al siguiente (fase 1: sin competir con la geografía).
    this.updateVideoWindows();
    // Las etiquetas también se recalculan cuando el estado las fuerza
    // (carga de países, preset, resize, restauración de contexto), no solo
    // al girar la cámara: si no, los nombres no aparecen hasta tocar el globo.
    if (changed || this.labelSelection === '__force__') this.updateLabels();
    if (!changed && !this.dirty && !fading) return;
    this.dirty = false;

    // El tamaño del pipeline se fijó en resize(); aquí no se toca por frame.
    this.post.render(this.sceneRoot.scene, this.camera);
  }

  private lastLabelIds: ReadonlySet<string> = new Set();
  private lastLabelMs = 0;
  private lastLabelCandidateCount = 0;
  private lastLabelRenderedCount = 0;

  /** Fuerza un nuevo reparto de etiquetas (p. ej. al abrir o cerrar paneles). */
  refreshLabels(): void {
    this.labelSelection = '__force__';
    this.dirty = true;
  }

  /** Métricas de etiquetas de la última actualización (auditoría/rendimiento). */
  labelDiagnostics(): { candidates: number; rendered: number; updateMs: number } {
    return {
      candidates: this.lastLabelCandidateCount,
      rendered: this.lastLabelRenderedCount,
      updateMs: this.lastLabelMs,
    };
  }

  private updateLabels(): void {
    if (!this.geoState || !this.labelSprites || !this.controls || !this.camera) return;
    const startedMs = performance.now();
    const cameraDistance = this.controls.getDistance();
    // La clave incluye la dirección de la cámara cuantizada: al girar se
    // recalcula aunque la distancia no cambie (antes solo mandaba la distancia
    // y los nombres quedaban congelados hasta cambiar el zoom).
    const viewDirNow = this.controls.getViewDirection();
    const qw = Math.round(viewDirNow.x * 40) / 40;
    const qh = Math.round(viewDirNow.y * 40) / 40;
    const qd = Math.round(viewDirNow.z * 40) / 40;
    const rounded = Math.round(cameraDistance * 20) / 20;
    const selId = this.selectedCountry?.iso ?? this.selectedCountry?.nameEs ?? '';
    const key = `${rounded}|${qw},${qh},${qd}|${this.geoState.labels}|${this.geoState.lines}|${this.geoState.poles}|${selId}`;
    if (this.labelSelection === key) return;
    this.labelSelection = key;
    const candidates: LabelCandidate[] = [];
    // Nombres de países: siempre activos (regla permanente), incluso en T3.
    // Candidatas: todos los países; la cara visible y el solapamiento deciden.
    // La densidad final la limita `maxCountryLabels` por perfil (pocos en T3):
    // limitar las candidatas a los N países más grandes del mundo dejaría sin
    // nombres a la cara visible si ninguno de esos países está frente a la cámara.
    if (this.countries && this.quality.labels) {
      candidates.push(...countryLabelCandidates(this.countries));
    }
    if (this.geoState.lines || this.geoState.poles) {
      for (const ref of referenceLabelCandidates()) {
        if (ref.kind === 'geo-line' && this.geoState.lines) candidates.push(ref);
        if (ref.kind === 'pole' && this.geoState.poles) candidates.push(ref);
      }
    }
    if (candidates.length === 0) { this.labelSprites.hideAll(); return; }
    const viewDir = this.controls.getViewDirection();
    const width = Math.max(1, this.container?.clientWidth ?? 800);
    const height = Math.max(1, this.container?.clientHeight ?? 500);
    const labelFont = labelFontPx({ width, height }, cameraDistance);
    const camera = this.camera;
    const project = (lat: number, lng: number) => {
      const p = latLngToVec3(lat, lng, 1);
      const v = new Vector3(p.x, p.y, p.z).project(camera);
      if (v.z > 1) return null;
      return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
    };
    // Obstáculos: ventanas de vídeo y también los paneles flotantes (migas y
    // controles). Un nombre que quedaría debajo de un panel se omite: no se
    // recorta contra su borde ni compite con la interfaz.
    const obstacleBoxes = (this.videoHost?.visiblePlacements() ?? []).map((p) => ({
      x0: p.centerPx.x - p.sizePx / 2,
      y0: p.centerPx.y - p.sizePx / 2,
      x1: p.centerPx.x + p.sizePx / 2,
      y1: p.centerPx.y + p.sizePx / 2,
    }));
    const stageRect = this.container?.getBoundingClientRect();
    const host = this.container?.closest('app-atlas-globe');
    if (stageRect && host) {
      for (const sel of ['.navcrumb', '.controldeck', '.atlas-rail']) {
        const el = host.querySelector(sel) as HTMLElement | null;
        if (!el || el.offsetParent === null) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        obstacleBoxes.push({
          x0: r.left - stageRect.left,
          y0: r.top - stageRect.top,
          x1: r.right - stageRect.left,
          y1: r.bottom - stageRect.top,
        });
      }
    }
    const placements = selectVisibleLabels(candidates, {
      cameraDistance, viewDir: viewDirNow, project,
      viewport: { width, height },
      maxTotalLabels: Math.max(0, this.quality.maxLabels),
      maxCountryLabels: Math.max(0, this.quality.maxCountryLabels),
      // Los umbrales de distancia legible están calibrados a la distancia
      // canónica de escritorio (2,6). En vertical el encuadre adaptativo aleja
      // la cámara (hasta ~4,67): sin esta escala ningún país sería elegible.
      distanceScale: Math.max(1, this.controls.getFitDistance() / 2.6),
      selectedId: selId || null,
      previousIds: this.lastLabelIds,
      obstacleBoxes,
      obstaclePaddingPx: 8,
      fontPx: labelFont,
    });
    void LABEL_FOV_DEG;
    this.syncDestinationMarker(project);
    this.lastLabelIds = new Set(placements.map((p) => p.candidate.id));
    this.lastLabelCandidateCount = candidates.length;
    this.lastLabelRenderedCount = placements.length;
    this.labelSprites.syncPlacements(placements, width, height, labelFont);
    this.lastLabelMs = performance.now() - startedMs;
  }

  private syncDestinationMarker(project: (lat: number, lng: number) => { x: number; y: number } | null): void {
    if (!this.labelSprites) return;
    if (this.selectedDestinoId === null) {
      this.labelSprites.clearDestinationMarker();
      return;
    }
    const destino = getDestino(this.selectedDestinoId);
    if (!destino) {
      this.labelSprites.clearDestinationMarker();
      return;
    }
    const p = geoVec3(destino.lat, destino.lon, 1);
    const viewDir = this.controls?.getViewDirection();
    const facing = viewDir ? p.x * viewDir.x + p.y * viewDir.y + p.z * viewDir.z : 0;
    if (facing < 0.2) {
      this.labelSprites.clearDestinationMarker();
      return;
    }
    const center = project(destino.lat, destino.lon);
    this.labelSprites.syncDestinationMarker(destino.id, center);
  }

  /** Diagnóstico de Fase 1 para auditoría de navegador. */
  destinationDiagnostics(): { selectedDestinoId: number | null; marker: { destinoId: number | null; visible: boolean } } {
    return {
      selectedDestinoId: this.selectedDestinoId,
      marker: this.labelSprites?.destinationMarkerDiagnostics() ?? { destinoId: null, visible: false },
    };
  }

  private lastPickDiagnostic: { hits: number; lat: number | null; lng: number | null; found: string | null } = { hits: -1, lat: null, lng: null, found: null };

  /** Diagnóstico del último clic (auditoría de selección). */
  pickDiagnostic(): { hits: number; lat: number | null; lng: number | null; found: string | null } {
    return { ...this.lastPickDiagnostic };
  }

  private handlePick(event: PointerEvent): void {
    if (!this.renderer || !this.camera || !this.countries || !this.sceneRoot) return;
    // Fase 2: durante el acercamiento cinematográfico se ignora todo clic:
    // no se puede seleccionar otro país por accidente a mitad de camino.
    if (this.navAnimating) return;
    if (this.pickDownX >= 0) {
      if (Math.hypot(event.clientX - this.pickDownX, event.clientY - this.pickDownY) > 6) {
        this.lastPickDiagnostic = { hits: -2, lat: null, lng: null, found: null };
        return;
      }
    }
    // Fase 1: al clicar el globo se quita la selección previa de destino si
    // el clic no coincide con un destino cercano y visible. No se abre
    // ningún vídeo: selección y entrada siguen siendo acciones distintas.
    if (this.selectedDestinoId !== null) {
      const sel = getDestino(this.selectedDestinoId);
      if (sel) {
        const sp = (() => {
          const p = geoVec3(sel.lat, sel.lon, 1);
          const v = new Vector3(p.x, p.y, p.z).project(this.camera);
          return v.z > 1 ? null : { x: ((v.x + 1) / 2) * (this.container?.clientWidth ?? 0), y: ((1 - v.y) / 2) * (this.container?.clientHeight ?? 0) };
        })();
        const rectNow = this.renderer.domElement.getBoundingClientRect();
        const inside = sp && Math.abs(event.clientX - rectNow.left - sp.x) <= 44 && Math.abs(event.clientY - rectNow.top - sp.y) <= 44;
        if (!inside) this.clearDestinationSelection();
      }
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const ndc = new Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -(((event.clientY - rect.top) / rect.height) * 2 - 1)
    );
    const raycaster = new Raycaster();
    raycaster.setFromCamera(ndc, this.camera);
    const sphere = this.sceneRoot.planet.getObjectByName('atlas-planet');
    // El rayo debe probarse contra la esfera unitaria, no contra la malla:
    // el material de superficie puede no ser intersectable por raycast según
    // su configuración, y el globo visible es de todos modos una esfera r=1.
    // (Una auditoría de navegador midió hits=0 contra la malla en la etiqueta
    // de España, con el rayo pasando por el centro visible del globo.)
    sphere?.updateMatrixWorld(true);
    const hits = sphereIntersect(raycaster.ray, sphere?.matrixWorld);
    this.lastPickDiagnostic = { hits: hits ? 1 : 0, lat: null, lng: null, found: null };
    if (!hits) { this.clearSelection(); return; }
    const hit = { point: hits };
    // La esfera está en la raíz del grupo `planet` sin rotación: el punto de
    // impacto en mundo ya está en los ejes de geo.ts. (Una corrección previa
    // con `worldToLocal` era innecesaria: la cámara se mueve, el globo no.)
    const local = hit.point.clone().normalize();
    const lat = (Math.asin(Math.max(-1, Math.min(1, local.y))) * 180) / Math.PI;
    const lng = (Math.atan2(local.x, local.z) * 180) / Math.PI;
    this.lastPickDiagnostic = { hits: 1, lat, lng, found: null };
    let foundFeature: (typeof this.countries.features)[number] | null = null;
    for (const feature of this.countries.features) {
      if (pointInCountry(lng, lat, feature)) {
        foundFeature = feature;
        break;
      }
    }
    if (!foundFeature) {
      this.clearSelection();
      return;
    }
    this.lastPickDiagnostic.found = foundFeature.nameEs;
    // Fase 2: el doble clic sobre el TERRITORIO (geometría real, no solo la
    // etiqueta) entra en el país. Dos clics suaves y cercanos en el tiempo
    // y en pantalla sobre el mismo país cuentan como doble clic.
    const nowMs = performance.now();
    const isDblClick =
      nowMs - this.navLastDblClickMs < 450 &&
      Math.hypot(event.clientX - this.navLastDblClickX, event.clientY - this.navLastDblClickY) < 48 &&
      this.navLastDblCountry === foundFeature.nameEs;
    this.navLastDblClickMs = nowMs;
    this.navLastDblClickX = event.clientX;
    this.navLastDblClickY = event.clientY;
    this.navLastDblCountry = foundFeature.nameEs;
    if (isDblClick) {
      // Ya estamos dentro de este país: el doble clic lo recentra, sin
      // reiniciar el estado ni volver a guardar la cámara del mundo.
      if (this.navLevel === 'country' && this.navCountry?.nameEs === foundFeature.nameEs) {
        this.navAnimating = true;
        this.navAnimStartMs = nowMs;
        this.navAnimDurationMs = this.reducedMotion ? 0 : 1400;
        if (!this.reducedMotion) {
          window.setTimeout(() => {
            this.navAnimating = false;
            this.dirty = true;
          }, this.navAnimDurationMs + 100);
        } else {
          this.navAnimating = false;
        }
        this.controls?.focusOn(
          geoVec3(foundFeature.labelLat, foundFeature.labelLng, 1),
          countryZoomDistance(foundFeature)
        );
        this.dirty = true;
        return;
      }
      this.enterCountry(foundFeature.nameEs);
      return;
    }
    // Clic simple: selecciona el país sin entrar (en mundo, solo resalte;
    // en país, solo si es el país actual: otro país exige doble clic).
    if (this.navLevel === 'country') {
      if (this.navCountry && foundFeature.nameEs === this.navCountry.nameEs) {
        this.setSelection(foundFeature.nameEs, foundFeature.iso);
      }
      return;
    }
    this.setSelection(foundFeature.nameEs, foundFeature.iso);
  }

  private setSelection(nameEs: string, iso: string | null): void {
    this.selectedCountry = { nameEs, iso };
    this.rebuildSelectedBorder();
    this.labelSelection = '__force__';
    this.dirty = true;
    this.emit({ type: 'country-selected', nameEs, iso });
  }

  private clearSelection(): void {
    if (!this.selectedCountry && !this.geoLayers?.selectedBorders) return;
    this.selectedCountry = null;
    if (this.geoLayers?.selectedBorders) {
      const old = this.geoLayers.selectedBorders;
      this.geoLayers.group.remove(old);
      old.geometry?.dispose?.();
      const mat = old.material as { dispose?: () => void } | { dispose?: () => void }[] | null;
      if (Array.isArray(mat)) mat.forEach((m) => m?.dispose?.()); else mat?.dispose?.();
      this.geoLayers.selectedBorders = null;
    }
    this.labelSelection = '__force__';
    this.dirty = true;
    this.emit({ type: 'country-cleared' });
  }

  private rebuildSelectedBorder(): void {
    if (!this.geoLayers || !this.countries || !this.selectedCountry) return;
    if (this.geoLayers.selectedBorders) {
      const old = this.geoLayers.selectedBorders;
      this.geoLayers.group.remove(old);
      old.geometry?.dispose?.();
      const mat = old.material as { dispose?: () => void } | { dispose?: () => void }[] | null;
      if (Array.isArray(mat)) mat.forEach((m) => m?.dispose?.()); else mat?.dispose?.();
      this.geoLayers.selectedBorders = null;
    }
    const borders = createSelectedBorder(this.registry, this.countries, this.selectedCountry.iso ?? this.selectedCountry.nameEs);
    if (borders) {
      this.geoLayers.selectedBorders = borders;
      this.geoLayers.group.add(borders);
    }
  }

  private handleContextLost(event: Event): void {
    event.preventDefault();
    this.lost = true;
    this.releaseAllVideoWindows();
    this.emit({ type: 'context-lost' });
  }

  private handleContextRestored(): void {
    if (this.disposed) return;
    // No se destruye la escena: Three vuelve a subir geometrías, texturas y
    // objetivos al nuevo contexto en el siguiente render.
    this.lost = false;
    this.labelSelection = '__force__';
    this.dirty = true;
    this.emit({ type: 'context-restored' });
  }

  private disposeScene(): void {
    this.post?.dispose();
    this.sceneRegistry.disposeAll();
    this.registry.disposeAll();
    this.sceneRoot = null;
    this.dayTexture = null;
    this.nightTexture = null;
    this.cloudTexture = null;
    this.geoLayers = null;
    this.geoGroup = null;
    this.countries = null;
    this.labelSprites = null;
    this.selectedCountry = null;
  }

  private emit(event: AtlasEngineEvent): void {
    try {
      this.onEvent?.(event);
    } catch {
      /* un consumidor roto no rompe el motor */
    }
  }
}

/**
 * Intersección rayo–esfera unitaria en ejes locales (sin depender de la malla).
 * Devuelve el punto local normalizado o `null` si el rayo no toca la esfera.
 */
function sphereIntersect(ray: { origin: Vector3; direction: Vector3 }, matrixWorld?: unknown): Vector3 | null {
  void matrixWorld;
  const o = ray.origin;
  const d = ray.direction;
  const b = o.x * d.x + o.y * d.y + o.z * d.z;
  const c = o.x * o.x + o.y * o.y + o.z * o.z - 1;
  const disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  if (t < 0) return null;
  const p = new Vector3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t);
  return p.normalize();
}
