import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import gsap from 'gsap';
import { GsapAnimationService } from '../../shared/animations/gsap-animation.service';
import { MotionPreferenceService } from '../../shared/motion/motion-preference.service';

interface NavLink {
  num: string;
  label: string;
  path: string;
  accent: string;
}

const ACCENTS: Record<string, string> = {
  seccion1: '#2196f3',
  seccion2: '#52b788',
  seccion3: '#f4631e',
};

@Component({
  selector: 'app-navbar',
  standalone: false,
  styleUrl: './navbar.scss',
  templateUrl: './navbar.html',
})
export class Navbar implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('nav') navRef!: ElementRef<HTMLElement>;

  readonly links: NavLink[] = [
    { num: '01', label: 'Liceo', path: '/seccion1', accent: ACCENTS['seccion1'] },
    { num: '02', label: 'TecnoDigital', path: '/seccion2', accent: ACCENTS['seccion2'] },
    { num: '03', label: 'Explora RD', path: '/seccion3', accent: ACCENTS['seccion3'] },
  ];

  private readonly subscription = new Subscription();

  constructor(
    private readonly router: Router,
    private readonly animations: GsapAnimationService,
    private readonly motion: MotionPreferenceService
  ) {}

  ngOnInit(): void {
    this.subscription.add(
      this.router.events
        .pipe(filter((event) => event instanceof NavigationEnd))
        .subscribe((event) => this.applyAccent((event as NavigationEnd).urlAfterRedirects))
    );

    this.applyAccent(this.router.url);
  }

  ngAfterViewInit(): void {
    if (this.motion.reduced()) {
      gsap.set(this.navRef.nativeElement, { y: 0, opacity: 1 });
      return;
    }
    gsap.fromTo(
      this.navRef.nativeElement,
      { y: -80, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', delay: 0.15 }
    );
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  /** Navega cerrando la cortina de paneles. */
  go(event: Event, path: string): void {
    if (this.router.url === path) {
      return;
    }

    event.preventDefault();
    this.animations.navigateWithTransition(() => this.router.navigate([path]));
  }

  private applyAccent(url: string): void {
    const section = url.match(/seccion([123])/);
    const accent = section ? ACCENTS[`seccion${section[1]}`] : ACCENTS['seccion1'];
    document.documentElement.style.setProperty('--accent', accent);
  }
}
