import { AfterViewInit, ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import gsap from 'gsap';
import { routeAnimations } from './shared/animations/route-animations';
import { GsapAnimationService } from './shared/animations/gsap-animation.service';

const INTERACTIVE =
  'a, button, .area-card, .destino-card, .service-row, .page-dot, .editorial-item';

@Component({
  selector: 'app-root',
  standalone: false,
  styleUrl: './app.scss',
  templateUrl: './app.component.html',
  animations: [routeAnimations],
})
export class App implements AfterViewInit, OnDestroy {
  currentPage = 1;
  showIntro = true;

  private readonly subscription = new Subscription();
  private cursorDot?: HTMLElement;
  private cursorRing?: HTMLElement;
  private frame = 0;
  private lerpX = 0;
  private lerpY = 0;
  private targetX = 0;
  private targetY = 0;

  private readonly onMouseMove = (event: MouseEvent): void => {
    this.targetX = event.clientX;
    this.targetY = event.clientY;

    if (this.cursorDot) {
      gsap.to(this.cursorDot, {
        x: event.clientX,
        y: event.clientY,
        duration: 0.08,
        ease: 'power2.out',
        overwrite: true,
      });
    }
  };

  private readonly onMouseOver = (event: MouseEvent): void => {
    if (!this.isInteractive(event.target)) {
      return;
    }

    if (this.cursorRing) {
      gsap.to(this.cursorRing, {
        width: 70,
        height: 70,
        borderColor: 'rgba(255,255,255,.8)',
        duration: 0.3,
        ease: 'power2.out',
      });
    }
    if (this.cursorDot) {
      gsap.to(this.cursorDot, { scale: 0.4, duration: 0.3, ease: 'power2.out' });
    }
  };

  private readonly onMouseOut = (event: MouseEvent): void => {
    if (!this.isInteractive(event.target)) {
      return;
    }

    if (this.cursorRing) {
      gsap.to(this.cursorRing, {
        width: 40,
        height: 40,
        borderColor: 'rgba(255,255,255,.4)',
        duration: 0.3,
        ease: 'power2.out',
      });
    }
    if (this.cursorDot) {
      gsap.to(this.cursorDot, { scale: 1, duration: 0.3, ease: 'power2.out' });
    }
  };

  constructor(
    private readonly router: Router,
    private readonly animations: GsapAnimationService,
    private readonly cdr: ChangeDetectorRef
  ) {
    this.subscription.add(
      this.router.events
        .pipe(filter((event) => event instanceof NavigationEnd))
        .subscribe((event) => this.syncPage((event as NavigationEnd).urlAfterRedirects))
    );

    this.syncPage(this.router.url);
  }

  ngAfterViewInit(): void {
    this.initCursor();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
    cancelAnimationFrame(this.frame);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('mouseover', this.onMouseOver);
    document.removeEventListener('mouseout', this.onMouseOut);
  }

  onIntroComplete(): void {
    this.showIntro = false;
    this.cdr.detectChanges();
    this.initCursor();
  }

  goTo(n: number): void {
    if (n === this.currentPage) {
      return;
    }

    this.animations.navigateWithTransition(() => this.router.navigate([`/seccion${n}`]));
  }

  getRoute(outlet: RouterOutlet): number {
    const data = outlet?.activatedRouteData as { page?: number } | undefined;
    return data?.page ?? this.currentPage;
  }

  private syncPage(url: string): void {
    const match = url.match(/seccion([123])/);
    const page = match ? Number(match[1]) : 1;

    if (page !== this.currentPage) {
      this.currentPage = page;
      this.cdr.detectChanges();
    }
  }

  private initCursor(): void {
    cancelAnimationFrame(this.frame);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('mouseover', this.onMouseOver);
    document.removeEventListener('mouseout', this.onMouseOut);

    this.cursorDot = document.getElementById('cursor') ?? undefined;
    this.cursorRing = document.getElementById('cursor-ring') ?? undefined;

    if (!this.cursorDot || !this.cursorRing) {
      return;
    }

    this.lerpX = window.innerWidth / 2;
    this.lerpY = window.innerHeight / 2;
    this.targetX = this.lerpX;
    this.targetY = this.lerpY;

    gsap.set([this.cursorDot, this.cursorRing], { xPercent: -50, yPercent: -50 });
    gsap.set(this.cursorRing, { x: this.lerpX, y: this.lerpY });
    gsap.set(this.cursorDot, { x: this.lerpX, y: this.lerpY });

    const loop = (): void => {
      this.lerpX += (this.targetX - this.lerpX) * 0.12;
      this.lerpY += (this.targetY - this.lerpY) * 0.12;

      if (this.cursorRing) {
        gsap.set(this.cursorRing, { x: this.lerpX, y: this.lerpY });
      }

      this.frame = requestAnimationFrame(loop);
    };

    this.frame = requestAnimationFrame(loop);

    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('mouseover', this.onMouseOver);
    document.addEventListener('mouseout', this.onMouseOut);
  }

  private isInteractive(target: EventTarget | null): boolean {
    const element = target as HTMLElement | null;
    return !!element?.closest?.(INTERACTIVE);
  }
}
