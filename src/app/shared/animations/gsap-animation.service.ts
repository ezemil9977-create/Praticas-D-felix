import { Injectable } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPreferenceService } from '../motion/motion-preference.service';

@Injectable({ providedIn: 'root' })
export class GsapAnimationService {
  constructor(private motion: MotionPreferenceService) {
    gsap.registerPlugin(ScrollTrigger);
  }

  private isReduced(): boolean {
    return this.motion.reduced();
  }

  /** Entrada del hero de cada sección. */
  animateHero(container: HTMLElement): void {
    if (this.isReduced()) {
      const eyebrow = container.querySelectorAll<HTMLElement>('.hero-eyebrow');
      const title = container.querySelectorAll<HTMLElement>('.hero-title');
      const body = container.querySelectorAll<HTMLElement>('.hero-body');
      const cta = container.querySelectorAll<HTMLElement>('.hero-cta');
      gsap.set(eyebrow, { opacity: 1, x: 0 });
      gsap.set(title, { opacity: 1, y: 0 });
      gsap.set(body, { opacity: 1, y: 0 });
      gsap.set(cta, { opacity: 1, y: 0 });
      return;
    }
    const eyebrow = container.querySelectorAll<HTMLElement>('.hero-eyebrow');
    const title = container.querySelectorAll<HTMLElement>('.hero-title');
    const body = container.querySelectorAll<HTMLElement>('.hero-body');
    const cta = container.querySelectorAll<HTMLElement>('.hero-cta');

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    if (eyebrow.length) {
      tl.fromTo(eyebrow, { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.5 }, 0);
    }
    if (title.length) {
      tl.fromTo(
        title,
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 0.7, stagger: 0.06 },
        0.12
      );
    }
    if (body.length) {
      tl.fromTo(body, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6 }, 0.38);
    }
    if (cta.length) {
      tl.fromTo(cta, { opacity: 0, y: 15 }, { opacity: 1, y: 0, duration: 0.5 }, 0.52);
    }
  }

  /** Cards / filas que aparecen al hacer scroll dentro del contenedor de la página. */
  animateCards(container: HTMLElement, scroller: HTMLElement): void {
    if (this.isReduced()) {
      const selectors = ['.area-card', '.service-row', '.destino-card'];
      selectors.forEach((selector) => {
        const items = gsap.utils.toArray<HTMLElement>(container.querySelectorAll(selector));
        gsap.set(items, { opacity: 1, y: 0, x: 0 });
      });
      return;
    }
    const selectors = ['.area-card', '.service-row', '.destino-card'];

    selectors.forEach((selector) => {
      const items = gsap.utils.toArray<HTMLElement>(container.querySelectorAll(selector));
      if (!items.length) {
        return;
      }

      const trigger = items[0].parentElement ?? items[0];

      gsap.fromTo(
        items,
        { opacity: 0, y: 48 },
        {
          opacity: 1,
          y: 0,
          duration: 0.75,
          ease: 'power3.out',
          stagger: 0.12,
          scrollTrigger: {
            trigger,
            scroller,
            start: 'top 88%',
            toggleActions: 'play none none none',
          },
        }
      );
    });

    ScrollTrigger.refresh();
  }

  /** Cortina de 3 paneles que tapa la pantalla. */
  transitionOut(onComplete: () => void): void {
    const panels = this.panels();
    if (!panels.length) {
      onComplete();
      return;
    }

    if (this.isReduced()) {
      onComplete();
      return;
    }

    gsap.killTweensOf(panels);
    gsap.set(panels, { display: 'block' });
    gsap.to(panels, {
      width: '33.34%',
      duration: 0.45,
      ease: 'power3.inOut',
      stagger: 0.08,
      overwrite: true,
      onComplete,
    });
  }

  /** Descubre la nueva ruta retirando los paneles. */
  transitionIn(): void {
    const panels = this.panels();
    if (!panels.length) {
      return;
    }

    if (this.isReduced()) {
      gsap.set(panels, { display: 'none', width: '0%' });
      return;
    }

    gsap.killTweensOf(panels);
    gsap.to(panels, {
      width: '0%',
      duration: 0.45,
      ease: 'power3.inOut',
      stagger: 0.08,
      delay: 0.1,
      overwrite: true,
      onComplete: () => gsap.set(panels, { display: 'none' }),
    });
  }

  /** Navega con la cortina: cierra, cambia de ruta y abre. */
  navigateWithTransition(navigate: () => void): void {
    if (this.isReduced()) {
      navigate();
      this.transitionIn();
      return;
    }
    this.transitionOut(() => {
      navigate();
      window.setTimeout(() => this.transitionIn(), 140);
    });
  }

  private panels(): HTMLElement[] {
    return Array.from(document.querySelectorAll<HTMLElement>('.t-panel'));
  }
}
