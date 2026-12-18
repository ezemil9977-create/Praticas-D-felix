import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import gsap from 'gsap';
import { SwarmService } from './shared/swarm/swarm.service';
import { MotionPreferenceService } from './shared/motion/motion-preference.service';

@Component({
  selector: 'app-root',
  standalone: false,
  styleUrl: './app.scss',
  templateUrl: './app.component.html',
})
export class App implements AfterViewInit, OnDestroy {
  /** Signal: la app es zoneless y un campo mutable no refresca la vista. */
  readonly showScrollHint = signal(true);

  /** Índice (0-2) de la sección activa para los indicadores laterales. */
  readonly activeSection = signal(0);

  @ViewChild('cursorLayer') cursorLayer!: ElementRef<HTMLElement>;

  private rafId = 0;
  private ringLoop: (() => void) | null = null;
  private onMove!: (e: MouseEvent) => void;
  private onScroll!: () => void;
  private readonly subscription = new Subscription();

  constructor(
    private swarm: SwarmService,
    private motion: MotionPreferenceService,
    private router: Router
  ) {
    this.syncSection(this.router.url);
    this.subscription.add(
      this.router.events
        .pipe(filter((event) => event instanceof NavigationEnd))
        .subscribe((event) => this.syncSection((event as NavigationEnd).urlAfterRedirects))
    );
  }

  ngAfterViewInit(): void {
    this.swarm.initCursors(this.cursorLayer.nativeElement);

    // Cursor propio del sitio.
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    this.onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (this.motion.reduced()) {
        gsap.set('#user-cursor', { x: mx, y: my });
      } else {
        gsap.to('#user-cursor', { x: mx, y: my, duration: 0.08 });
        // El anillo solo se anima mientras hay movimiento: al quedarse quieto el
        // bucle se detiene y se reanuda con el siguiente mousemove.
        if (this.rafId === 0 && this.ringLoop) {
          this.rafId = requestAnimationFrame(this.ringLoop);
        }
      }
    };
    document.addEventListener('mousemove', this.onMove);

    if (!this.motion.reduced()) {
      this.ringLoop = () => {
        rx += (mx - rx) * 0.11;
        ry += (my - ry) * 0.11;
        gsap.set('#user-ring', { x: rx, y: ry });
        if (Math.abs(mx - rx) < 0.5 && Math.abs(my - ry) < 0.5) {
          this.rafId = 0; // reposo: no gastar frames
          return;
        }
        this.rafId = requestAnimationFrame(this.ringLoop!);
      };
      this.rafId = requestAnimationFrame(this.ringLoop);
    } else {
      this.rafId = 0;
    }

    // Pista de scroll: solo visible al inicio de cada sección.
    this.onScroll = () => {
      this.showScrollHint.set(window.scrollY < 100);
    };
    window.addEventListener('scroll', this.onScroll, { passive: true });
    this.onScroll();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
    document.removeEventListener('mousemove', this.onMove);
    window.removeEventListener('scroll', this.onScroll);
    cancelAnimationFrame(this.rafId);
    this.swarm.destroy();
  }

  goTo(index: number): void {
    if (index === this.activeSection()) {
      return;
    }
    void this.router.navigate([`/seccion${index + 1}`]);
  }

  private syncSection(url: string): void {
    const match = (url || '').match(/seccion([123])/);
    this.activeSection.set(match ? Number(match[1]) - 1 : 0);
  }
}
