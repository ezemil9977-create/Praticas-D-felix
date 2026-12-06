import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter, Subject, takeUntil } from 'rxjs';
import gsap from 'gsap';
import { SwarmService } from './shared/swarm/swarm.service';

@Component({
  selector: 'app-root',
  standalone: false,
  styleUrl: './app.scss',
  templateUrl: './app.component.html',
})
export class App implements AfterViewInit, OnDestroy {
  navVisible = false;
  activeSection = 0;
  showScrollHint = true;

  @ViewChild('cursorLayer') cursorLayer!: ElementRef<HTMLElement>;
  @ViewChild('mainNav') mainNav!: ElementRef<HTMLElement>;

  private destroy$ = new Subject<void>();
  private rafId = 0;
  private onMove!: (e: MouseEvent) => void;
  private onScroll!: () => void;

  constructor(private swarm: SwarmService, private router: Router) {}

  ngAfterViewInit(): void {
    this.swarm.initCursors(this.cursorLayer.nativeElement);

    // user cursor
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    this.onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      gsap.to('#user-cursor', { x: mx, y: my, duration: 0.08 });
    };
    document.addEventListener('mousemove', this.onMove);

    const raf = () => {
      rx += (mx - rx) * 0.11;
      ry += (my - ry) * 0.11;
      gsap.set('#user-ring', { x: rx, y: ry });
      this.rafId = requestAnimationFrame(raf);
    };
    this.rafId = requestAnimationFrame(raf);

    // navbar build
    setTimeout(() => {
      const workers = this.swarm.getFreeCursors(4);
      this.swarm.sendToWork(workers, this.mainNav.nativeElement, 60);
      setTimeout(() => {
        this.navVisible = true;
      }, 400);
      setTimeout(() => {
        this.swarm.disperseCursors(workers, 0);
      }, 900);
    }, 400);

    // scroll hint
    this.onScroll = () => {
      this.showScrollHint = window.scrollY < 100;
    };
    window.addEventListener('scroll', this.onScroll);

    // router events
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntil(this.destroy$))
      .subscribe((e) => {
        const url = (e as NavigationEnd).urlAfterRedirects;
        if (url.includes('seccion1')) {
          this.activeSection = 0;
          document.documentElement.style.setProperty('--accent', '#2196f3');
        } else if (url.includes('seccion2')) {
          this.activeSection = 1;
          document.documentElement.style.setProperty('--accent', '#52b788');
        } else if (url.includes('seccion3')) {
          this.activeSection = 2;
          document.documentElement.style.setProperty('--accent', '#f4631e');
        }
      });
  }

  goTo(i: number): void {
    const routes = ['/seccion1', '/seccion2', '/seccion3'];
    this.router.navigate([routes[i]]);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    document.removeEventListener('mousemove', this.onMove);
    window.removeEventListener('scroll', this.onScroll);
    cancelAnimationFrame(this.rafId);
  }
}