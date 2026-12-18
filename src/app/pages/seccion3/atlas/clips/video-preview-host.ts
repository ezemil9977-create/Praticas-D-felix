/**
 * Ventanas circulares de vídeo sobre el globo (vista previa).
 *
 * Contrato de costes (perf-tier): máximo dos decodificadores de vista
 * previa simultáneos (`MAX_PREVIEW_SLOTS`). Las ventanas reutilizan los
 * elementos `<video>` creados por destino visible; nunca se crean todos
 * los vídeos del manifiesto al entrar, y al salir se/pausan liberan
 * (`pause`, `removeAttribute('src')`, `load()`, `remove()`), sin dejar
 * loops ni decodificadores activos.
 *
 * El motor es el único que mueve las ventanas: este host solo coloca los
 * elementos DOM en píxeles CSS del contenedor (proyección del motor, igual
 * que las etiquetas DOM) y enciende/apaga el vídeo de las ventanas visibles.
 * No crea render loops ni gestores paralelos: el ciclo de vida lo manda el
 * `GlobeEngine` a través de `AtlasBridgeService`.
 */
import { MAX_PREVIEW_SLOTS } from '../core/perf-tier';
import type { MediaKinds } from '../core/destino';
import { getDestino } from '../data/catalogo';
import { mediaFor } from '../data/media-manifest.data';

export interface VideoWindowPlacement {
  destinoId: number;
  centerPx: { x: number; y: number };
  sizePx: number;
  /** Orden de prioridad (0 = más visible); limita los decodificadores. */
  priority: number;
}

export interface VideoPreviewDiagnostics {
  activeDecoders: number;
  domElements: number;
  playing: number;
}

interface WindowState {
  destinoId: number;
  el: HTMLVideoElement;
  media: MediaKinds;
  title: string;
  playing: boolean;
  failed: boolean;
  /** Centro y tamaño realmente pintados (ya recortados al escenario). */
  cx: number;
  cy: number;
  sizePx: number;
}

const WINDOW_CSS =
  'position:absolute;top:0;left:0;border-radius:9999px;overflow:hidden;' +
  'border:1px solid rgba(255,255,255,0.35);object-fit:cover;background:#000;' +
  'pointer-events:auto;cursor:pointer;z-index:5;will-change:transform;';

/**
 * Crea/apaga ventanas de vídeo según las colocaciones del motor.
 * Cada ventana es un `<video>` circular con el nombre del destino y su
 * país como etiqueta inferior (solo texto; sin audio: `muted`, `playsinline`).
 */
export class VideoPreviewHost {
  private windows = new Map<number, WindowState>();
  private labels = new Map<number, HTMLElement>();
  private lastPlacements: VideoWindowPlacement[] = [];

  constructor(
    private readonly container: HTMLElement,
    private readonly onSelect?: (destinoId: number) => void
  ) {}

  /**
   * Coloca y enciende hasta `MAX_PREVIEW_SLOTS` ventanas; apaga el resto.
   * Fase 1: `focusedId` resalta el destino seleccionado y, si tiene ventana,
   * lo mantiene como primera prioridad sin crear decodificadores nuevos.
   */
  syncPlacements(placements: readonly VideoWindowPlacement[], focusedId: number | null = null): void {
    this.lastPlacements = [...placements];
    const ordered = [...placements].sort((a, b) => {
      if (focusedId !== null && a.destinoId === focusedId && b.destinoId !== focusedId) return -1;
      if (focusedId !== null && b.destinoId === focusedId && a.destinoId !== focusedId) return 1;
      return a.priority - b.priority;
    });
    const active = ordered.slice(0, MAX_PREVIEW_SLOTS);
    const activeIds = new Set(active.map((p) => p.destinoId));

    for (const placement of active) {
      const media = mediaFor(placement.destinoId);
      const destino = getDestino(placement.destinoId);
      if (!media?.loopUrl || !destino) continue;
      let state = this.windows.get(placement.destinoId);
      if (!state) {
        const el = document.createElement('video');
        el.muted = true;
        el.loop = true;
        el.playsInline = true;
        el.preload = 'metadata';
        el.title = `Ver vídeo de ${destino.nombre}, ${destino.pais}`;
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.dataset['videoSelect'] = String(placement.destinoId);
        el.addEventListener('click', () => this.onSelect?.(placement.destinoId));
        el.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            this.onSelect?.(placement.destinoId);
          }
        });
        el.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        el.style.cssText = WINDOW_CSS;
        el.dataset['videoDestino'] = String(placement.destinoId);
        el.setAttribute('aria-label', `${destino.nombre}, ${destino.pais}`);
        const label = document.createElement('span');
        label.className = 'atlas-video-label';
        label.textContent = `${destino.nombre} · ${destino.pais}`;
        label.style.cssText =
          'position:absolute;top:0;left:0;padding:2px 7px;border-radius:9999px;' +
          'background:rgba(6,10,18,0.72);color:rgba(255,250,240,0.96);' +
          'font:600 11px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;' +
          'white-space:nowrap;pointer-events:none;z-index:6;';
        this.container.appendChild(el);
        this.container.appendChild(label);
        state = {
          destinoId: placement.destinoId,
          el,
          media,
          title: `${destino.nombre} · ${destino.pais}`,
          playing: false,
          failed: false,
          cx: 0,
          cy: 0,
          sizePx: Math.round(placement.sizePx),
        };
        el.addEventListener('error', () => {
          state!.failed = true;
          state!.playing = false;
        });
        this.windows.set(placement.destinoId, state);
        this.labels.set(placement.destinoId, label);
        el.src = media.loopUrl;
      }
      const label = this.labels.get(placement.destinoId);
      const size = Math.round(placement.sizePx);
      // Clamp al área visible del stage (H-01): el disco nunca sale del
      // contenedor; la etiqueta se desplaza según el espacio disponible.
      const half = size / 2;
      const cw = Math.max(1, this.container.clientWidth);
      const ch = Math.max(1, this.container.clientHeight);
      const cx = Math.max(half, Math.min(cw - half, placement.centerPx.x));
      const cy = Math.max(half, Math.min(ch - half, placement.centerPx.y));
      const x = Math.round(cx - half);
      const y = Math.round(cy - half);
      state.cx = cx;
      state.cy = cy;
      state.sizePx = size;
      state.el.style.width = `${size}px`;
      state.el.style.height = `${size}px`;
      state.el.style.transform = `translate(${x}px, ${y}px)`;
      state.el.style.display = '';
      const focused = focusedId !== null && placement.destinoId === focusedId;
      state.el.dataset['focused'] = focused ? 'true' : 'false';
      state.el.style.border = focused
        ? '3px solid rgba(212,168,87,0.98)'
        : '1px solid rgba(255,255,255,0.35)';
      state.el.style.boxShadow = focused ? '0 0 0 3px rgba(212,168,87,0.35)' : '';
      if (label) {
        const lx = Math.max(0, Math.min(Math.max(0, cw - label.offsetWidth), Math.round(cx - label.offsetWidth / 2)));
        const labelBelow = y + size + 4 <= ch - 22;
        const ly = labelBelow ? y + size + 4 : Math.max(0, y - 26);
        label.style.transform = `translate(${lx}px, ${ly}px)`;
        label.style.display = '';
      }
      if (!state.playing && !state.failed) {
        state.playing = true;
        // Sin audio: muted siempre. El play() puede fallar por políticas del
        // navegador; en ese caso la ventana muestra el póster y no rompe nada.
        void state.el.play().catch(() => {
          state!.playing = false;
        });
      }
    }

    for (const [id, state] of this.windows) {
      if (!activeIds.has(id)) this.releaseWindow(id, state);
    }
  }

  /** Libera una ventana: pausa, quita la fuente y descarta el elemento. */
  private releaseWindow(id: number, state: WindowState): void {
    state.el.pause();
    state.el.removeAttribute('src');
    state.el.load();
    state.el.remove();
    this.labels.get(id)?.remove();
    this.labels.delete(id);
    this.windows.delete(id);
  }

  /**
   * Colocaciones realmente visibles (Fase 1: las etiquetas las evitan).
   * Devuelve el centro ya recortado al escenario y el tamaño pintado, no la
   * proyección sin recortar: así el obstáculo coincide con el círculo DOM.
   */
  visiblePlacements(): readonly VideoWindowPlacement[] {
    return [...this.windows.values()].map((s) => ({
      destinoId: s.destinoId,
      centerPx: { x: s.cx, y: s.cy },
      sizePx: s.sizePx,
      priority: 0,
    }));
  }

  /** Diagnóstico para pruebas: decodificadores activos y elementos en el DOM. */
  diagnostics(): VideoPreviewDiagnostics {
    let playing = 0;
    for (const s of this.windows.values()) if (!s.el.paused) playing++;
    return {
      activeDecoders: this.windows.size,
      domElements: this.windows.size,
      playing,
    };
  }

  /** Libera todas las ventanas (al salir de la experiencia o al destruir el motor). */
  releaseAll(): void {
    for (const [id, state] of [...this.windows]) this.releaseWindow(id, state);
    this.windows.clear();
    this.labels.clear();
  }
}
