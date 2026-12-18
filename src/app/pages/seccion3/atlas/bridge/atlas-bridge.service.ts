import { Injectable } from '@angular/core';
import type { PerfTier } from '../core/perf-tier';
import type { GeoLayerState } from '../core/geo-state';
import { sunDirectionForInstant } from '../core/solar-engine';
import type { AtlasEngine } from '../engine/globe-engine';
import type { AtlasEvent } from './atlas-events';

/**
 * Única frontera Angular ↔ motor (contrato §4).
 * El puente importa `three` solo de forma diferida, a través del motor.
 * Una instancia por página: nunca `providedIn: 'root'`.
 */
@Injectable()
export class AtlasBridgeService {
  private engine: AtlasEngine | null = null;
  private listeners = new Set<(event: AtlasEvent) => void>();
  private disposed = false;
  private pending: Promise<void> | null = null;
  private simTimeMs = Date.now();
  private geoState: GeoLayerState | null = null;
  /** Fase 1: selección pedida antes de que el motor existiera. */
  private pendingDestinoId: number | null = null;

  /** Carga el motor y lo monta. Si se destruye antes, no monta nada. */
  async mount(
    container: HTMLElement,
    opts: { tier: PerfTier; reducedMotion?: boolean }
  ): Promise<void> {
    if (this.disposed || this.engine) return;
    this.pending = (async () => {
      const { AtlasEngine, WebglUnavailableError } = await import('../engine/globe-engine');
      if (this.disposed) return;
      const engine = new AtlasEngine();
      this.engine = engine;
      try {
        engine.mount(container, {
          tier: opts.tier,
          reducedMotion: opts.reducedMotion,
          onEvent: (e) => this.emit(e),
        });
        // El reloj pudo cambiar antes de que el motor existiera: se aplica ahora.
        engine.setSunDirection(sunDirectionForInstant(new Date(this.simTimeMs)));
        if (this.geoState) engine.setGeoState(this.geoState);
        if (this.pendingDestinoId !== null) engine.selectDestination(this.pendingDestinoId);
      } catch (error) {
        this.engine = null;
        engine.dispose();
        if (error instanceof WebglUnavailableError) {
          this.emit({ type: 'webgl-unavailable' });
          return;
        }
        this.emit({
          type: 'error',
          message: error instanceof Error ? error.message : 'Fallo al montar el motor',
        });
      }
    })();
    await this.pending;
  }

  /** Pausa o reanuda el renderizado sin destruir el motor. */
  setActive(active: boolean): void {
    this.engine?.setActive(active);
  }

  /**
   * Reloj único: `simTime` en milisegundos UTC (contrato §4).
   * El cálculo astronómico vive en `core/solar-engine`; el motor solo recibe
   * el vector solar ya resuelto.
   */
  setSimTime(ms: number): void {
    if (!Number.isFinite(ms)) return;
    this.simTimeMs = ms;
    this.engine?.setSunDirection(sunDirectionForInstant(new Date(ms)));
  }

  /** Suscripción a eventos; devuelve la función para desuscribirse. */
  onEvent(cb: (event: AtlasEvent) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  /**
   * Estado geográfico (Misión 10.2 §6-9). Guarda el último valor: si el motor
   * aún no existe, se aplica al montar. Sin tocar el reloj solar.
   */
  setGeoState(state: GeoLayerState): void {
    this.geoState = { ...state };
    this.engine?.setGeoState(this.geoState);
  }

  /** Quita la selección de país en el motor (10.2 §7). */
  clearCountry(): void {
    this.engine?.clearCountry();
  }

  /** Fase 2: entra al nivel país en el motor (mismo bucle único). */
  enterCountry(pais: string): void {
    try { this.engine?.enterCountry(pais); } catch { /* el globo no se rompe */ }
  }

  /** Fase 2: regresa al nivel mundo (Destino → País → Mundo). */
  exitToWorld(): void {
    try { this.engine?.exitToWorld(); } catch { /* sin motor: nada que restaurar */ }
  }

  /** Fase 2: diagnóstico del nivel jerárquico (auditoría). */
  navDiagnostics(): unknown {
    try { return this.engine?.navDiagnostics() ?? null; } catch { return null; }
  }

  /** Diagnóstico del último clic de selección (auditoría). */
  pickDiagnostic(): { hits: number; lat: number | null; lng: number | null; found: string | null } | null {
    try { return this.engine?.pickDiagnostic() ?? null; } catch { return null; }
  }

  /** Recalcula las etiquetas cuando cambia el espacio libre (paneles). */
  refreshLabels(): void {
    try { this.engine?.refreshLabels(); } catch { /* sin motor: nada que repartir */ }
  }

  /** Franja inferior reservada por la hoja inferior abierta (px CSS). */
  setBottomInset(insetPx: number): void {
    try { this.engine?.setBottomInset(insetPx); } catch { /* sin motor: nada que reencuadrar */ }
  }

  /** Diagnóstico del encuadre (hoja inferior y distancia de encaje). */
  frameDiagnostics(): { bottomInset: number; fitDistance: number; viewOffset: boolean } | null {
    try { return this.engine?.frameDiagnostics() ?? null; } catch { return null; }
  }

  /** Diagnóstico de etiquetas (auditoría de rendimiento). */
  labelDiagnostics(): { candidates: number; rendered: number; updateMs: number } | null {
    try { return this.engine?.labelDiagnostics() ?? null; } catch { return null; }
  }

  /**
   * Foco de cámara hacia un destino (misión de vídeos por regiones).
   * Delega en el motor existente; sin motor (fallback) no hace nada.
   */
  focusDestination(destinoId: number): void {
    try { this.engine?.focusDestination(destinoId); } catch { /* el globo no se rompe */ }
  }

  /** Fase 1: selecciona un destino sin abrir el vídeo. */
  selectDestination(destinoId: number): void {
    this.pendingDestinoId = destinoId;
    try { this.engine?.selectDestination(destinoId); } catch { /* sin motor: queda pendiente */ }
  }

  /** Fase 1: quita la selección de destino. */
  clearDestinationSelection(): void {
    this.pendingDestinoId = null;
    try { this.engine?.clearDestinationSelection(); } catch { /* sin motor: nada que limpiar */ }
  }

  /** Diagnóstico de Fase 1 (selección y marcador). */
  destinationDiagnostics(): { selectedDestinoId: number | null; marker: { destinoId: number | null; visible: boolean } } | null {
    try { return this.engine?.destinationDiagnostics() ?? null; } catch { return null; }
  }

  /** Guarda la cámara actual antes del viaje inmersivo (H-05). */
  saveCamera(): void {
    try { this.engine?.saveCamera(); } catch { /* sin motor: nada que guardar */ }
  }

  /** Restaura la cámara guardada al salir de la inmersión (H-05). */
  restoreCamera(): void {
    try { this.engine?.restoreCamera(); } catch { /* sin motor: nada que restaurar */ }
  }

  /** Suspensión inmersiva: libera previas y detiene el render (C-01). */
  setImmersiveActive(active: boolean): void {
    try { this.engine?.setImmersiveActive(active); } catch { /* sin motor: nada que suspender */ }
  }

  /** Iluminación ambiental del visor: conecta el canvas y el vídeo. */
  attachAmbient(host: HTMLElement, video: HTMLVideoElement): void {
    try { this.engine?.attachAmbient(host, video); } catch { /* sin motor: queda el póster */ }
  }

  /** Suelta la luz ambiental y devuelve el canvas al escenario. */
  detachAmbient(): void {
    try { this.engine?.detachAmbient(); } catch { /* noop */ }
  }

  setAmbientOpacity(value: number): void {
    try { this.engine?.setAmbientOpacity(value); } catch { /* noop */ }
  }

  setAmbientParams(params: { intensity?: number; blur?: number; saturation?: number; diffusion?: number }): void {
    try { this.engine?.setAmbientParams(params); } catch { /* noop */ }
  }

  ambientDiagnostics(): { active: boolean; attached: boolean; opacity: number } | null {
    try { return this.engine?.ambientDiagnostics() ?? null; } catch { return null; }
  }

  /** Foco cinematográfico a distancia elegida (viaje de entrada). */
  focusDestinationAt(destinoId: number, distance: number): void {
    try { this.engine?.focusDestinationAt(destinoId, distance); } catch { /* el globo no se rompe */ }
  }

  /** Diagnóstico de ventanas de vídeo (auditoría de decodificadores). */
  videoDiagnostics(): { activeDecoders: number; domElements: number; playing: number } | null {
    try { return this.engine?.videoDiagnostics() ?? null; } catch { return null; }
  }

  /** Destruye el motor y deja de emitir eventos. Idempotente. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.engine?.dispose();
    this.engine = null;
    this.listeners.clear();
  }

  private emit(event: AtlasEvent): void {
    if (this.disposed) return;
    this.listeners.forEach((cb) => {
      try {
        cb(event);
      } catch {
        /* un suscriptor roto no rompe el resto */
      }
    });
  }
}
