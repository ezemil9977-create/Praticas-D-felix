import { Injectable, OnDestroy, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class MotionPreferenceService implements OnDestroy {
  private mql: MediaQueryList | null = null;
  private handler: ((e: MediaQueryListEvent) => void) | null = null;
  readonly reduced = signal(false);

  constructor() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.mql = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reduced.set(this.mql.matches);
      this.handler = (e: MediaQueryListEvent) => this.reduced.set(e.matches);
      this.mql.addEventListener('change', this.handler);
    }
  }

  ngOnDestroy(): void {
    if (this.mql && this.handler) {
      this.mql.removeEventListener('change', this.handler);
    }
  }
}
