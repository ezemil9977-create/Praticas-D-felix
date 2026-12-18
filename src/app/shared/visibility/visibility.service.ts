import { Injectable, OnDestroy, Signal, signal } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

/**
 * Única escucha de `visibilitychange` de la aplicación (DT-05 / DEC-013).
 * Expone el estado como signal (`hidden`) y como stream (`visible$`).
 * No pausa nada por sí mismo: los consumidores deciden qué pausar.
 */
@Injectable({ providedIn: 'root' })
export class VisibilityService implements OnDestroy {
  private readonly hiddenState = signal(this.readHidden());
  /** `true` cuando la pestaña está oculta. */
  readonly hidden: Signal<boolean> = this.hiddenState.asReadonly();

  private readonly visibleSubject = new BehaviorSubject<boolean>(!this.hiddenState());
  /** `true` cuando la pestaña está visible; emite el estado actual al suscribirse. */
  readonly visible$: Observable<boolean> = this.visibleSubject.asObservable();

  private listening = false;
  private readonly onChange = (): void => this.sync();

  constructor() {
    this.attach();
  }

  /** Suscribe la escucha única (idempotente). */
  private attach(): void {
    if (this.listening || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', this.onChange);
    this.listening = true;
  }

  /** Retira la escucha; se llama solo al destruir el servicio. */
  private detach(): void {
    if (!this.listening || typeof document === 'undefined') return;
    document.removeEventListener('visibilitychange', this.onChange);
    this.listening = false;
  }

  private readHidden(): boolean {
    if (typeof document === 'undefined') return false;
    return document.visibilityState === 'hidden';
  }

  private sync(): void {
    const hidden = this.readHidden();
    if (hidden === this.hiddenState()) return;
    this.hiddenState.set(hidden);
    this.visibleSubject.next(!hidden);
  }

  ngOnDestroy(): void {
    this.detach();
    this.visibleSubject.complete();
  }
}
