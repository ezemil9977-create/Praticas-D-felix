import { Injectable, signal } from '@angular/core';
import gsap from 'gsap';

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

function startOfUtcDay(ms: number): number {
  const d = new Date(ms);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Reloj único de Atlas (Fase 3 §6, DISENO_MOTOR_SOLAR §8).
 *
 * - `simTime` en UTC: la única fuente temporal.
 * - En vivo sigue el reloj con tolerancia de 1 s sobre el ticker de GSAP
 *   (TD-02: sin segundo bucle ni `setInterval` propio).
 * - El deslizador cubre 24 h de la fecha UTC elegida.
 * - «En vivo» sigue la hora real; «Simulado» congela y permite mover el instante.
 */
@Injectable()
export class TimeController {
  private readonly timeSig = signal<number>(Date.now());
  private readonly liveSig = signal(true);
  private readonly baseSig = signal<number>(startOfUtcDay(Date.now()));

  private readonly listeners = new Set<(ms: number) => void>();
  private started = false;
  private lastTick = 0;
  private readonly onTick = (): void => this.tick();

  readonly simTime = this.timeSig.asReadonly();
  readonly isLive = this.liveSig.asReadonly();
  readonly baseDateMs = this.baseSig.asReadonly();

  /** Minutos UTC del día simulado (0…1439), para el `<input type="range">`. */
  sliderMinutes(): number {
    return Math.floor((this.timeSig() - this.baseSig()) / MINUTE_MS);
  }

  /** Suscripción a cada cambio de `simTime`. Devuelve la baja. */
  subscribe(cb: (ms: number) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  /** Arranca el seguimiento del reloj real (si sigue en modo En vivo). */
  start(): void {
    if (this.started) return;
    this.started = true;
    this.lastTick = performance.now();
    gsap.ticker.add(this.onTick);
    if (this.liveSig()) this.syncNow();
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    gsap.ticker.remove(this.onTick);
  }

  /** Mueve el reloj simulado a un instante concreto y sale de En vivo. */
  setSimTime(ms: number): void {
    if (!Number.isFinite(ms)) return;
    this.liveSig.set(false);
    this.baseSig.set(startOfUtcDay(ms));
    this.publish(ms);
  }

  setSliderMinutes(minutes: number): void {
    const clamped = Math.min(1439, Math.max(0, Math.round(minutes)));
    this.liveSig.set(false);
    this.publish(this.baseSig() + clamped * MINUTE_MS);
  }

  /** Cambia la fecha UTC conservando la hora del día simulada. */
  setDate(dateIso: string): void {
    const parsed = Date.parse(`${dateIso}T00:00:00Z`);
    if (!Number.isFinite(parsed)) return;
    const minutes = ((this.timeSig() - this.baseSig()) / MINUTE_MS + 1440) % 1440;
    this.liveSig.set(false);
    this.baseSig.set(parsed);
    this.publish(parsed + Math.round(minutes) * MINUTE_MS);
  }

  /** Vuelve a la hora real. */
  goLive(): void {
    this.syncNow();
  }

  /** Fecha UTC del instante simulado en formato `YYYY-MM-DD`. */
  dateIso(): string {
    return new Date(this.timeSig()).toISOString().slice(0, 10);
  }

  private syncNow(): void {
    const now = Date.now();
    this.liveSig.set(true);
    this.baseSig.set(startOfUtcDay(now));
    this.publish(now);
  }

  private tick(): void {
    if (!this.started || !this.liveSig()) return;
    const now = performance.now();
    if (now - this.lastTick < 1000) return;
    this.lastTick = now;
    const real = Date.now();
    this.baseSig.set(startOfUtcDay(real));
    this.publish(real);
  }

  private publish(ms: number): void {
    this.timeSig.set(ms);
    this.listeners.forEach((cb) => {
      try {
        cb(ms);
      } catch {
        /* un suscriptor roto no detiene el reloj */
      }
    });
  }
}

export { DAY_MS, MINUTE_MS };
