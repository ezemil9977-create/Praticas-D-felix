/**
 * Reproducción inmersiva (HLS hasta 1080p) con un solo decodificador.
 *
 * El anfitrión de Angular (AtlasGlobe) posee el elemento `<video>` del
 * visor; este host solo lo alimenta y lo libera. Sin dependencias nuevas:
 * el HLS nativo (`canPlayType('application/vnd.apple.mpegurl')`, Safari) se
 * usa tal cual; en Chrome se carga el manifiesto con `fetch` mínimo y se
 * reproducen los segmentos .ts secuencialmente con MediaSource, o, si el
 * navegador no lo soporta, se muestra el póster con un aviso (la
 * experiencia no depende de este visor para funcionar).
 *
 * Liberación completa al salir: pausa, quita `src`, `load()`, revoca el
 * object URL de MediaSource y descarta los listeners. Nunca queda un
 * decodificador inmersivo activo tras cerrar.
 */
import type { MediaKinds } from '../core/destino';

export type ImmersiveState = 'idle' | 'loading' | 'playing' | 'poster' | 'error';

export interface ImmersiveHostDeps {
  /** Crea/descarta el visor en el DOM (lo posee AtlasGlobe). */
  video: HTMLVideoElement;
  posterEl: HTMLElement | null;
  onState?: (state: ImmersiveState, destinoId: number | null) => void;
  /**
   * El navegador bloqueó la reproducción con sonido (política de autoplay).
   * El host sigue en silencio; el anfitrión desbloqueará con la primera
   * interacción válida del usuario.
   */
  onAudioBlocked?: () => void;
}

export class VideoImmersiveHost {
  private currentDestinoId: number | null = null;
  private state: ImmersiveState = 'idle';
  private objectUrl: string | null = null;
  private abort: (() => void) | null = null;
  private sourceBuffer: SourceBuffer | null = null;
  private mediaSource: MediaSource | null = null;
  private queue: ArrayBuffer[] = [];
  private appending = false;
  private destroyed = false;
  // Token de operación (H-04): cada apertura/cierre lo incrementa; ningún
  // resultado asíncrono de una operación vieja puede escribir estado.
  private generation = 0;
  private abortController: AbortController | null = null;

  constructor(private readonly deps: ImmersiveHostDeps) {}

  get destinoId(): number | null {
    return this.currentDestinoId;
  }

  getState(): ImmersiveState {
    return this.state;
  }

  /**
   * Abre el vídeo inmersivo de un destino; libera el anterior si lo había.
   * Por defecto arranca CON sonido (`startMuted = false`); si el navegador
   * lo bloquea, se avisa por `onAudioBlocked` y se sigue en silencio.
   */
  async open(destinoId: number, media: MediaKinds, opts?: { startMuted?: boolean }): Promise<void> {
    const gen = ++this.generation;
    this.release();
    this.currentDestinoId = destinoId;
    const { video } = this.deps;
    video.muted = opts?.startMuted ?? false;
    video.playsInline = true;
    video.loop = false;
    if (media.posterUrl) {
      video.poster = media.posterUrl;
      if (this.deps.posterEl) {
        this.deps.posterEl.style.backgroundImage = `url("${media.posterUrl}")`;
      }
    }
    this.setState('loading');
    try {
      // HLS nativo primero cuando el navegador lo decodifica (Chrome lo
      // anuncia como «maybe» y sí carga el manifiesto); MediaSource es el
      // respaldo. Verificado en Chrome real: la vía nativa llega a
      // 1920×1080; la MSE con el códec declarado fallaba al append.
      if (media.immersiveUrl && this.isNativeHls(video)) {
        video.removeAttribute('poster');
        video.volume = 1;
        video.src = media.immersiveUrl;
        // Vigilante de arranque: si el manifiesto no avanza (readyState 0
        // sostenido pese a play()), se fuerza un segundo play() — en
        // Chrome real la promesa inicial puede quedar pendiente mientras
        // src ya está asignado; el reintento sí decodifica.
        await this.playWithWatchdog(video, gen, destinoId, media.immersiveUrl);
        return;
      }
      if (media.immersiveUrl && typeof MediaSource !== 'undefined') {
        await this.playViaMediaSource(destinoId, media.immersiveUrl, gen);
        return;
      }
      if (media.loopUrl) {
        // Fallback honesto: sin HLS disponible se muestra el derivado de
        // vista previa en el visor (720p), nunca un archivo inventado.
        video.src = media.loopUrl;
        try {
          await video.play();
        } catch (err) {
          if (!this.handleAutoplayBlocked(err)) throw err;
          await video.play().catch(() => undefined);
        }
        if (this.isCurrent(gen, destinoId)) this.setState('playing');
        return;
      }
      this.setState('poster');
    } catch {
      // Error de carga/reproducción: se muestra el póster y no se rompe el globo.
      // Solo si esta apertura sigue siendo la vigente (H-04).
      if (this.isCurrent(gen, destinoId)) {
        this.setState('error');
        this.showPoster();
      }
    }
  }

  /**
   * Reproduce esperando a que el medio arranque; si en 2,5 s no hay datos
   * (readyState 0) pese a play(), reintenta play() una vez. Si aun así no
   * arranca, lanza para que open() pase a error visible con reintento.
   */
  private async playWithWatchdog(video: HTMLVideoElement, gen: number, destinoId: number, url: string): Promise<void> {
    const poll = (ms: number) => new Promise<boolean>((resolve) => {
      const t0 = Date.now();
      const check = () => {
        if (video.readyState > 0 || Date.now() - t0 >= ms) resolve(video.readyState > 0);
        else setTimeout(check, 200);
      };
      check();
    });
    // No se awaita la promesa de play(): en Chrome real puede quedar
    // pendiente indefinidamente con readyState 0 (verificado). Se observa
    // readyState con sondeo; si no llegan datos, se reasigna el origen y
    // se vuelve a reproducir (también verificado que así arranca).
    // Si el rechazo es por la política de autoplay con sonido, se pasa a
    // silencio y se avisa para desbloquear con la primera interacción.
    void video.play().catch((err) => {
      if (this.handleAutoplayBlocked(err)) void video.play().catch(() => undefined);
    });
    if (await poll(3000)) {
      if (this.isCurrent(gen, destinoId)) this.setState('playing');
      return;
    }
    if (!this.isCurrent(gen, destinoId)) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.src = url;
    void video.play().catch((err) => {
      if (this.handleAutoplayBlocked(err)) void video.play().catch(() => undefined);
    });
    if (await poll(4000)) {
      if (this.isCurrent(gen, destinoId)) this.setState('playing');
      return;
    }
    throw new Error('sin arranque tras reintento');
  }

  private isCurrent(gen: number, destinoId: number): boolean {
    return !this.destroyed && gen === this.generation && this.currentDestinoId === destinoId;
  }

  /** Pausa o reanuda el vídeo; reinicia si ya terminó (H-02/H-03). */
  togglePlay(): void {
    const video = this.deps.video;
    if (video.paused || video.ended) {
      if (video.ended) {
        try { video.currentTime = 0; } catch { /* el elemento puede estar vacío */ }
      }
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }

  /** Activa o silencia el sonido; si el vídeo terminó, lo reinicia (H-03). */
  setMuted(muted: boolean): void {
    const video = this.deps.video;
    video.muted = muted;
    if (!muted && (video.paused || video.ended)) {
      if (video.ended) {
        try { video.currentTime = 0; } catch { /* el elemento puede estar vacío */ }
      }
      void video.play().catch(() => undefined);
    }
  }

  /** Busca una posición (segundos); la llama el control de progreso (L-02). */
  seek(seconds: number): void {
    const video = this.deps.video;
    if (Number.isFinite(video.duration) && video.duration > 0) {
      try { video.currentTime = Math.max(0, Math.min(seconds, video.duration)); } catch { /* sin medio cargado */ }
    }
  }

  /** Estado real de reproducción para reflejar los controles (H-02). */
  playback(): { playing: boolean; ended: boolean; muted: boolean; currentTime: number; duration: number } {
    const video = this.deps.video;
    return {
      playing: !video.paused && !video.ended,
      ended: video.ended,
      muted: video.muted,
      currentTime: Number.isFinite(video.currentTime) ? video.currentTime : 0,
      duration: Number.isFinite(video.duration) ? video.duration : 0,
    };
  }

  /** Pausa si está sonando (pestaña oculta); no reanuda sola. */
  pauseIfPlaying(): void {
    const v = this.deps.video;
    if (!v.paused) v.pause();
  }

  /** Cierra la inmersión y libera por completo el único decodificador. */
  close(): void {
    // Invalida cualquier apertura en curso: su resultado se ignora (H-04).
    this.generation++;
    this.abortController?.abort();
    this.abortController = null;
    this.release();
    this.currentDestinoId = null;
    this.setState('idle');
  }

  /** Libera el visor (también al destruir el componente). */
  destroy(): void {
    this.destroyed = true;
    this.close();
  }

  diagnostics(): { activeDecoders: number; state: ImmersiveState; destinoId: number | null } {
    return {
      activeDecoders: this.currentDestinoId !== null && this.state !== 'idle' ? 1 : 0,
      state: this.state,
      destinoId: this.currentDestinoId,
    };
  }

  /** HLS nativo fiable solo si no hay MediaSource (Safari). */
  private isNativeHlsOnly(video: HTMLVideoElement): boolean {
    return this.isNativeHls(video) && typeof MediaSource === 'undefined';
  }

  private isNativeHls(video: HTMLVideoElement): boolean {
    try {
      return video.canPlayType('application/vnd.apple.mpegurl') !== '';
    } catch {
      return false;
    }
  }

  private showPoster(): void {
    const { video } = this.deps;
    video.pause();
    video.removeAttribute('src');
    video.load();
  }

  private async playViaMediaSource(destinoId: number, url: string, gen: number): Promise<void> {
    const controller = new AbortController();
    this.abortController = controller;
    const manifestRes = await fetch(url, { signal: controller.signal });
    if (!manifestRes.ok) throw new Error(`hls manifest ${manifestRes.status}`);
    const manifestText = await manifestRes.text();
    if (!this.isCurrent(gen, destinoId)) return;
    const base = url.slice(0, url.lastIndexOf('/') + 1);
    const segments = manifestText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));
    if (segments.length === 0) throw new Error('hls sin segmentos');

    const { video } = this.deps;
    const ms = new MediaSource();
    this.mediaSource = ms;
    this.objectUrl = URL.createObjectURL(ms);
    video.src = this.objectUrl;
    await new Promise<void>((resolve, reject) => {
      ms.addEventListener('sourceopen', () => resolve(), { once: true });
      ms.addEventListener('error', () => reject(new Error('mediasource')), { once: true });
      setTimeout(() => reject(new Error('mediasource timeout')), 8000);
    });
    if (!this.isCurrent(gen, destinoId)) return;
    const mime = 'video/mp2t; codecs="avc1.64002a, mp4a.40.2"';
    this.sourceBuffer = ms.addSourceBuffer(mime);
    this.sourceBuffer.mode = 'sequence';
    const pump = async () => {
      for (const seg of segments) {
        if (!this.isCurrent(gen, destinoId)) return;
        const res = await fetch(base + seg, { signal: controller.signal });
        if (!res.ok) throw new Error(`segmento ${seg} ${res.status}`);
        const buf = await res.arrayBuffer();
        await new Promise<void>((resolveAppend, rejectAppend) => {
          const sb = this.sourceBuffer!;
          const onUpdate = () => {
            sb.removeEventListener('updateend', onUpdate);
            resolveAppend();
          };
          const onErr = () => rejectAppend(new Error('sourcebuffer'));
          sb.addEventListener('updateend', onUpdate, { once: true });
          sb.addEventListener('error', onErr, { once: true });
          try {
            sb.appendBuffer(buf);
          } catch (e) {
            sb.removeEventListener('updateend', onUpdate);
            rejectAppend(e as Error);
          }
        });
      }
      if (this.mediaSource?.readyState === 'open') {
        this.mediaSource.endOfStream();
      }
    };
    void pump().catch(() => {
      if (this.isCurrent(gen, destinoId)) {
        this.setState('error');
        this.showPoster();
      }
    });
    // Play tras el primer append: antes de datos, play() puede quedar
    // pendiente o rechazado y el estado nunca llegaba a «playing».
    await this.waitForAppended();
    try {
      await video.play();
    } catch (err) {
      if (this.handleAutoplayBlocked(err)) {
        await video.play().catch(() => undefined);
      } else if (this.isCurrent(gen, destinoId)) {
        await video.play();
      }
    }
    if (this.isCurrent(gen, destinoId)) this.setState('playing');
  }

  /** Espera a que el SourceBuffer tenga datos (primer updateend). */
  private waitForAppended(): Promise<void> {
    return new Promise((resolve) => {
      const sb = this.sourceBuffer;
      if (!sb) return resolve();
      if (sb.buffered.length > 0) return resolve();
      const done = () => { sb.removeEventListener('updateend', done); resolve(); };
      sb.addEventListener('updateend', done, { once: true });
      setTimeout(resolve, 4000);
    });
  }

  /**
   * Detecta el rechazo por autoplay con sonido: silencia y avisa una vez.
   * Devuelve true si el fallo era ese (el llamador puede reintentar en mute).
   */
  private handleAutoplayBlocked(err: unknown): boolean {
    const e = err as { name?: string } | null;
    const blocked = e?.name === 'NotAllowedError' && !this.deps.video.muted;
    if (!blocked) return false;
    this.deps.video.muted = true;
    this.deps.onAudioBlocked?.();
    return true;
  }

  private release(): void {
    this.abort?.();
    this.abort = null;
    const { video } = this.deps;
    // Sin residuo sonoro: silenciar antes de soltar el origen.
    video.muted = true;
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.queue = [];
    this.appending = false;
    this.sourceBuffer = null;
    this.mediaSource = null;
  }

  private setState(state: ImmersiveState): void {
    this.state = state;
    this.deps.onState?.(state, this.currentDestinoId);
  }
}
