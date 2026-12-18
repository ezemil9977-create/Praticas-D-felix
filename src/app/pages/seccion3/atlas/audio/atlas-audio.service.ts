/**
 * Servicio centralizado de audio de Atlas de Luz (misión dic. 2026).
 *
 * Un único servicio en toda la aplicación gestiona:
 * - reproducción y pausa del ambiente activo (un solo elemento a la vez);
 * - volumen general, volumen ambiental y volumen de interfaz (este último
 *   reservado para futuros efectos; hoy no hay efectos de interfaz);
 * - silencio global (interruptor de sonido) y parada manual;
 * - cambio de contexto (mundo → país → destino → inmersión) con fundidos;
 * - cancelación de reproducciones anteriores y prevención de duplicados;
 * - liberación de decodificadores y elementos al salir o destruir;
 * - errores de carga/reproducción y estado de audio bloqueado o no disponible;
 * - pausa al ocultar la pestaña y reanudación al volver si corresponde;
 * - coordinación con el audio propio de los vídeos inmersivos (el ambiente se
 *   aparta mientras el visor está abierto y se restaura al cerrar).
 *
 * Regla de autoplay: no se crea ni reproduce ningún elemento hasta que el
 * anfitrión recibe una interacción válida del usuario (`notifyUserGesture`).
 * Preferencias en `sessionStorage` con claves `atlas-audio-*`, el mismo
 * mecanismo usado por el tamaño de texto y el movimiento reducido.
 */
import { Injectable, InjectionToken, OnDestroy, computed, inject, signal } from '@angular/core';
import {
  ATLAS_AUDIO_MANIFEST,
  type AtlasAmbientTrack,
  type AtlasAudioManifest,
} from './audio-manifest';

export type AudioScope = 'world' | 'country' | 'destination';

export interface AtlasAudioContext {
  scope: AudioScope;
  country?: string | null;
  destinoId?: number | null;
}

export type AudioElementFactory = (url: string) => HTMLAudioElement;

export interface AtlasAudioConfig {
  manifest: AtlasAudioManifest;
  createElement: AudioElementFactory;
  fadeOutMs: number;
  fadeInMs: number;
}

export const ATLAS_AUDIO_CONFIG = new InjectionToken<AtlasAudioConfig>('ATLAS_AUDIO_CONFIG', {
  providedIn: 'root',
  factory: () => ({
    manifest: ATLAS_AUDIO_MANIFEST,
    createElement: (url: string) => {
      if (typeof Audio === 'undefined') throw new Error('Audio no disponible');
      return new Audio(url);
    },
    fadeOutMs: 420,
    fadeInMs: 900,
  }),
});

const STORAGE_KEYS = {
  enabled: 'atlas-audio-activo',
  master: 'atlas-audio-volumen-general',
  ambient: 'atlas-audio-volumen-ambiental',
} as const;

const clamp01 = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
};

interface ActiveTrack {
  track: AtlasAmbientTrack;
  el: HTMLAudioElement;
}

interface FadeState {
  el: HTMLAudioElement;
  track: AtlasAmbientTrack;
  from: number;
  to: number;
  level: number;
  startedAt: number;
  duration: number;
  timer: ReturnType<typeof setInterval>;
  onDone?: () => void;
}

@Injectable({ providedIn: 'root' })
export class AtlasAudioService implements OnDestroy {
  private readonly config = inject(ATLAS_AUDIO_CONFIG);
  private readonly tracks = this.config.manifest.tracks;
  private readonly trackById = new Map(this.tracks.map((t) => [t.id, t]));

  // ── Estado observable por la interfaz ────────────────────────────────────
  readonly enabled = signal(true);
  readonly playing = signal(false);
  readonly loading = signal(false);
  readonly blocked = signal(false);
  readonly unavailable = signal(false);
  readonly error = signal<string | null>(null);
  readonly stopped = signal(false);
  readonly currentTrackId = signal<string | null>(null);
  readonly context = signal<AtlasAudioContext>({ scope: 'world', country: null, destinoId: null });

  readonly masterVolume = signal(0.8);
  readonly ambientVolume = signal(0.6);
  /** Reservado para efectos de interfaz; hoy no hay archivos de ese tipo. */
  readonly uiVolume = signal(0.5);

  readonly masterPercent = computed(() => Math.round(this.masterVolume() * 100));
  readonly ambientPercent = computed(() => Math.round(this.ambientVolume() * 100));
  readonly currentTitle = computed(() => {
    const id = this.currentTrackId();
    return id ? (this.trackById.get(id)?.title ?? '') : '';
  });

  // ── Estado interno ───────────────────────────────────────────────────────
  private active: ActiveTrack | null = null;
  private outgoingEl: HTMLAudioElement | null = null;
  private fade: FadeState | null = null;
  private readonly elements = new Set<HTMLAudioElement>();
  private readonly errorHandlers = new WeakMap<HTMLAudioElement, () => void>();
  private switchToken = 0;
  private unlocked = false;
  private tabVisible = true;
  private immersive = false;
  private immersiveAmbient = false;
  private hiddenResume = false;
  private manualStop = false;
  private stoppedTrackId: string | null = null;

  constructor() {
    this.restorePreferences();
  }

  // ── Preferencias (mismo mecanismo: sessionStorage) ────────────────────────
  restorePreferences(): void {
    if (typeof window === 'undefined') return;
    try {
      const savedEnabled = window.sessionStorage.getItem(STORAGE_KEYS.enabled);
      if (savedEnabled === '0') this.enabled.set(false);
      else if (savedEnabled === '1') this.enabled.set(true);
      const savedMaster = window.sessionStorage.getItem(STORAGE_KEYS.master);
      if (savedMaster !== null) {
        const parsed = Number(savedMaster);
        if (Number.isFinite(parsed)) this.masterVolume.set(clamp01(parsed));
      }
      const savedAmbient = window.sessionStorage.getItem(STORAGE_KEYS.ambient);
      if (savedAmbient !== null) {
        const parsed = Number(savedAmbient);
        if (Number.isFinite(parsed)) this.ambientVolume.set(clamp01(parsed));
      }
    } catch {
      /* sin sesión: se usan los valores base */
    }
  }

  private persist(): void {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(STORAGE_KEYS.enabled, this.enabled() ? '1' : '0');
      window.sessionStorage.setItem(STORAGE_KEYS.master, String(this.masterVolume()));
      window.sessionStorage.setItem(STORAGE_KEYS.ambient, String(this.ambientVolume()));
    } catch {
      /* sin sesión: solo aplica en esta vista */
    }
  }

  // ── API pública ──────────────────────────────────────────────────────────
  /** Actualiza el contexto geográfico/visual; no reinicia si el track no cambia. */
  setContext(next: AtlasAudioContext): void {
    const cur = this.context();
    const nextCountry = next.country ?? null;
    const nextDestino = next.destinoId ?? null;
    if (
      cur.scope === next.scope &&
      (cur.country ?? null) === nextCountry &&
      (cur.destinoId ?? null) === nextDestino
    ) {
      return;
    }
    this.context.set({ scope: next.scope, country: nextCountry, destinoId: nextDestino });
    const resolved = this.resolveTrack(this.context());
    if (this.manualStop && resolved?.id !== this.stoppedTrackId) {
      this.manualStop = false;
      this.stoppedTrackId = null;
      this.stopped.set(false);
    }
    this.sync();
  }

  /** Interacción válida del usuario: desbloquea el autoplay pendiente. */
  notifyUserGesture(): void {
    this.unlocked = true;
    if (this.blocked()) this.blocked.set(false);
    if (!this.canPlay()) return;
    const track = this.resolveTrack(this.context());
    if (!track) return;
    if (this.manualStop && track.id === this.stoppedTrackId) return;
    if (this.active?.track.id === track.id) {
      if (this.active.el.paused && !this.loading()) {
        this.resumeActivePlayback(this.active.el, track);
      }
      return;
    }
    if (this.outgoingEl) this.hardReleaseOutgoing();
    this.switchTo(track);
  }

  toggleEnabled(): void {
    this.setEnabled(!this.enabled());
  }

  setEnabled(on: boolean): void {
    const next = !!on;
    if (this.enabled() === next) {
      if (next) this.sync();
      return;
    }
    this.enabled.set(next);
    this.persist();
    if (next) {
      // El clic en el interruptor es una interacción válida del usuario.
      this.unlocked = true;
      this.manualStop = false;
      this.stoppedTrackId = null;
      this.stopped.set(false);
      this.blocked.set(false);
      this.error.set(null);
      this.sync();
    } else {
      this.manualStop = false;
      this.fadeOutActive();
    }
  }

  setMasterVolume(value: number): void {
    const next = clamp01(value);
    if (this.masterVolume() === next) return;
    this.masterVolume.set(next);
    this.persist();
    this.refreshVolume();
  }

  setAmbientVolume(value: number): void {
    const next = clamp01(value);
    if (this.ambientVolume() === next) return;
    this.ambientVolume.set(next);
    this.persist();
    this.refreshVolume();
  }

  setUiVolume(value: number): void {
    const next = clamp01(value);
    if (this.uiVolume() === next) return;
    this.uiVolume.set(next);
  }

  /** Parada manual: funde el ambiente y no lo reinicia hasta nueva acción. */
  stop(): void {
    this.manualStop = true;
    this.stopped.set(true);
    this.stoppedTrackId = this.resolveTrack(this.context())?.id ?? null;
    this.fadeOutActive();
  }

  /** Pestaña oculta: silencio inmediato; al volver reanuda si era válido. */
  setTabVisible(visible: boolean): void {
    if (this.tabVisible === visible) return;
    this.tabVisible = visible;
    if (!visible) {
      this.hiddenResume =
        this.enabled() && !this.manualStop && !this.immersive && (!!this.active || this.loading());
      this.pauseForBackground();
    } else if (this.hiddenResume) {
      this.hiddenResume = false;
      this.sync();
    }
  }

  /**
   * Coordinación con el vídeo inmersivo: mientras el visor está abierto el
   * ambiente se aparta; al cerrar se restaura el contexto si sigue vigente.
   */
  setImmersiveActive(active: boolean, keepAmbient = false): void {
    if (this.immersive === active && this.immersiveAmbient === keepAmbient) return;
    this.immersive = active;
    this.immersiveAmbient = active && keepAmbient;
    if (active) {
      if (keepAmbient) {
        // El vídeo no trae audio propio: el ambiente sigue sonando durante
        // la inmersión, sin solaparse con ninguna pista del vídeo.
        this.hiddenResume = false;
        this.sync();
      } else {
        // El visor inmersivo tiene su propio audio: el ambiente se calla de
        // inmediato para no competir con el vídeo ni solaparse con él.
        this.hiddenResume = false;
        this.pauseForBackground();
      }
    } else {
      this.immersiveAmbient = false;
      this.sync();
    }
  }

  /** Diagnóstico de solo lectura para pruebas y evidencia. */
  diagnostics(): {
    context: AtlasAudioContext;
    enabled: boolean;
    playing: boolean;
    loading: boolean;
    blocked: boolean;
    unavailable: boolean;
    stopped: boolean;
    currentTrackId: string | null;
    activeInstances: number;
    totalElements: number;
    masterVolume: number;
    ambientVolume: number;
  } {
    return {
      context: this.context(),
      enabled: this.enabled(),
      playing: this.playing(),
      loading: this.loading(),
      blocked: this.blocked(),
      unavailable: this.unavailable(),
      stopped: this.stopped(),
      currentTrackId: this.currentTrackId(),
      activeInstances: this.active ? 1 : 0,
      totalElements: this.elements.size,
      masterVolume: this.masterVolume(),
      ambientVolume: this.ambientVolume(),
    };
  }

  /** Libera todo al salir de `/seccion3` o destruir el componente. */
  release(): void {
    this.switchToken++;
    this.hardReleaseOutgoing();
    if (this.fade) {
      clearInterval(this.fade.timer);
      this.fade = null;
    }
    if (this.active) {
      this.releaseEl(this.active.el);
      this.active = null;
    }
    for (const el of [...this.elements]) this.releaseEl(el);
    this.elements.clear();
    this.playing.set(false);
    this.loading.set(false);
    this.blocked.set(false);
    this.unavailable.set(false);
    this.error.set(null);
    this.currentTrackId.set(null);
    this.unlocked = false;
    this.tabVisible = true;
    this.immersive = false;
    this.immersiveAmbient = false;
    this.hiddenResume = false;
    this.manualStop = false;
    this.stoppedTrackId = null;
    this.stopped.set(false);
  }

  ngOnDestroy(): void {
    this.release();
  }

  // ── Lógica interna ───────────────────────────────────────────────────────
  private resolveTrack(ctx: AtlasAudioContext): AtlasAmbientTrack | null {
    const destinoId = ctx.destinoId ?? null;
    if (destinoId != null) {
      const specific = this.tracks.find(
        (t) =>
          t.scope === 'destination' &&
          (t.destinoId === destinoId ||
            (t.destinoIds?.includes(destinoId) ?? false))
      );
      if (specific) return specific;
    }
    if (ctx.country) {
      const countryTrack = this.tracks.find(
        (t) => t.scope === 'country' && t.country === ctx.country
      );
      if (countryTrack) return countryTrack;
    }
    return this.tracks.find((t) => t.scope === 'world') ?? null;
  }

  private canPlay(): boolean {
    return (
      this.enabled() &&
      this.unlocked &&
      this.tabVisible &&
      (!this.immersive || this.immersiveAmbient) &&
      !this.manualStop
    );
  }

  private effectiveVolume(track: AtlasAmbientTrack): number {
    return clamp01(this.masterVolume() * this.ambientVolume() * track.recommendedVolume);
  }

  private applyVolume(el: HTMLAudioElement, track: AtlasAmbientTrack, level: number): void {
    try {
      el.volume = clamp01(this.effectiveVolume(track) * clamp01(level));
    } catch {
      /* el elemento puede no estar disponible */
    }
  }

  private refreshVolume(): void {
    if (this.fade) {
      this.applyVolume(this.fade.el, this.fade.track, this.fade.level);
      return;
    }
    if (this.active) this.applyVolume(this.active.el, this.active.track, 1);
  }

  private currentLevel(el: HTMLAudioElement): number {
    if (this.fade && this.fade.el === el) return this.fade.level;
    return 1;
  }

  private sync(): void {
    if (!this.canPlay()) {
      this.fadeOutActive();
      return;
    }
    const track = this.resolveTrack(this.context());
    if (!track || (this.manualStop && track.id === this.stoppedTrackId)) {
      this.fadeOutActive();
      return;
    }
    if (this.active?.track.id === track.id) return;
    if (this.outgoingEl) this.hardReleaseOutgoing();
    this.switchTo(track);
  }

  private switchTo(track: AtlasAmbientTrack): void {
    const token = ++this.switchToken;
    this.error.set(null);
    const old = this.active;
    if (old && old.track.id === track.id) return;
    this.active = null;
    this.playing.set(false);
    this.currentTrackId.set(track.id);
    if (old) {
      this.loading.set(true);
      this.hardReleaseOutgoing();
      this.outgoingEl = old.el;
      const fromLevel = this.currentLevel(old.el);
      this.startFade(old.el, old.track, fromLevel, 0, this.config.fadeOutMs, () => {
        if (this.outgoingEl === old.el) this.outgoingEl = null;
        this.releaseEl(old.el);
        if (token !== this.switchToken) return;
        this.startTrack(track, token);
      });
    } else {
      this.startTrack(track, token);
    }
  }

  private startTrack(track: AtlasAmbientTrack, token: number): void {
    let el: HTMLAudioElement;
    try {
      el = this.config.createElement(track.path);
    } catch {
      this.failPlayback('No se pudo crear el reproductor de audio.');
      return;
    }
    if (!el) {
      this.failPlayback('No se pudo crear el reproductor de audio.');
      return;
    }
    this.loading.set(true);
    this.elements.add(el);
    try {
      el.loop = true;
      el.preload = 'none';
      el.volume = 0;
    } catch {
      /* atributos no críticos */
    }
    const onError = (): void => {
      if (this.active?.el !== el) return;
      this.active = null;
      this.currentTrackId.set(null);
      this.playing.set(false);
      this.loading.set(false);
      this.unavailable.set(true);
      this.error.set('No se pudo cargar el sonido.');
      this.releaseEl(el);
    };
    this.errorHandlers.set(el, onError);
    el.addEventListener?.('error', onError);
    this.active = { track, el };
    this.currentTrackId.set(track.id);
    this.startFade(el, track, 0, 1, this.config.fadeInMs);

    let playResult: Promise<void> | undefined;
    try {
      playResult = el.play();
    } catch (err) {
      this.handlePlayFailure(err, el);
      return;
    }
    if (playResult && typeof playResult.then === 'function') {
      playResult
        .then(() => {
          if (token !== this.switchToken || this.active?.el !== el) return;
          this.loading.set(false);
          this.playing.set(true);
          this.blocked.set(false);
          this.unavailable.set(false);
          this.error.set(null);
        })
        .catch((err: unknown) => {
          if (token !== this.switchToken || this.active?.el !== el) return;
          this.handlePlayFailure(err, el);
        });
    } else {
      this.loading.set(false);
      this.playing.set(true);
    }
  }

  private resumeActivePlayback(el: HTMLAudioElement, track: AtlasAmbientTrack): void {
    let result: Promise<void> | undefined;
    try {
      result = el.play();
    } catch (err) {
      this.handlePlayFailure(err, el);
      return;
    }
    if (result && typeof result.then === 'function') {
      result
        .then(() => {
          if (this.active?.el !== el) return;
          this.playing.set(true);
          this.blocked.set(false);
        })
        .catch((err: unknown) => {
          if (this.active?.el === el) this.handlePlayFailure(err, el);
        });
    } else {
      this.playing.set(true);
    }
    void track;
  }

  private handlePlayFailure(err: unknown, el: HTMLAudioElement): void {
    const name = (err as { name?: string } | null)?.name;
    this.active = null;
    this.currentTrackId.set(null);
    this.playing.set(false);
    this.loading.set(false);
    this.releaseEl(el);
    if (name === 'NotAllowedError') {
      this.blocked.set(true);
      this.error.set(null);
    } else {
      this.unavailable.set(true);
      this.error.set('No se pudo reproducir el sonido.');
    }
  }

  private failPlayback(message: string): void {
    this.playing.set(false);
    this.loading.set(false);
    this.currentTrackId.set(null);
    this.unavailable.set(true);
    this.error.set(message);
  }

  private fadeOutActive(): void {
    const cur = this.active;
    if (!cur) {
      if (!this.outgoingEl) {
        this.playing.set(false);
        this.loading.set(false);
      }
      return;
    }
    const fromLevel = this.currentLevel(cur.el);
    this.switchToken++;
    this.hardReleaseOutgoing();
    this.active = null;
    this.currentTrackId.set(null);
    this.playing.set(false);
    this.loading.set(false);
    this.outgoingEl = cur.el;
    this.startFade(cur.el, cur.track, fromLevel, 0, this.config.fadeOutMs, () => {
      if (this.outgoingEl === cur.el) this.outgoingEl = null;
      this.releaseEl(cur.el);
    });
  }

  private pauseForBackground(): void {
    this.switchToken++;
    this.hardReleaseOutgoing();
    if (this.fade) {
      clearInterval(this.fade.timer);
      this.fade = null;
    }
    const cur = this.active;
    this.active = null;
    this.currentTrackId.set(null);
    this.playing.set(false);
    this.loading.set(false);
    if (cur) this.releaseEl(cur.el);
  }

  private startFade(
    el: HTMLAudioElement,
    track: AtlasAmbientTrack,
    from: number,
    to: number,
    duration: number,
    onDone?: () => void
  ): void {
    if (this.fade) {
      clearInterval(this.fade.timer);
      this.fade = null;
    }
    if (duration <= 0) {
      this.applyVolume(el, track, to);
      if (to <= 0) {
        try {
          el.pause();
        } catch {
          /* noop */
        }
      }
      onDone?.();
      return;
    }
    const startedAt = Date.now();
    const tick = (): void => {
      if (!this.fade || this.fade.el !== el) return;
      const progress = Math.min(1, (Date.now() - startedAt) / duration);
      const level = from + (to - from) * progress;
      this.fade.level = level;
      this.applyVolume(el, track, level);
      if (progress >= 1) {
        clearInterval(this.fade.timer);
        this.fade = null;
        onDone?.();
      }
    };
    const timer = setInterval(tick, 20);
    this.fade = { el, track, from, to, level: from, startedAt, duration, timer, onDone };
    tick();
  }

  private hardReleaseOutgoing(): void {
    if (!this.outgoingEl) return;
    const el = this.outgoingEl;
    this.outgoingEl = null;
    this.releaseEl(el);
  }

  private releaseEl(el: HTMLAudioElement): void {
    if (this.fade && this.fade.el === el) {
      clearInterval(this.fade.timer);
      this.fade = null;
    }
    const handler = this.errorHandlers.get(el);
    if (handler) {
      try {
        el.removeEventListener?.('error', handler);
      } catch {
        /* noop */
      }
      this.errorHandlers.delete(el);
    }
    try {
      el.volume = 0;
      el.pause();
      el.removeAttribute('src');
      el.load();
    } catch {
      /* el elemento puede estar vacío o simulado */
    }
    this.elements.delete(el);
  }
}
