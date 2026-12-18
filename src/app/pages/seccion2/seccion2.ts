import { AfterViewInit, Component, ElementRef, OnDestroy, QueryList, ViewChild, ViewChildren } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SwarmService } from '../../shared/swarm/swarm.service';
import { MotionPreferenceService } from '../../shared/motion/motion-preference.service';

gsap.registerPlugin(ScrollTrigger);

interface Service {
  num: string;
  name: string;
  desc: string;
  tag: string;
  icon: string;
}

@Component({
  selector: 'app-seccion2',
  standalone: false,
  styleUrl: './seccion2.scss',
  templateUrl: './seccion2.html',
})
export class Seccion2 implements AfterViewInit, OnDestroy {
  @ViewChild('sectionLabel') sectionLabel!: ElementRef<HTMLElement>;
  @ViewChild('sectionTitle') sectionTitle!: ElementRef<HTMLElement>;
  @ViewChildren('serviceRow') serviceRows!: QueryList<ElementRef<HTMLElement>>;

  built = false;

  services: Service[] = [
    { num: '01', name: 'Reparación & Diagnóstico', desc: 'Reparación profesional de laptops, PCs y smartphones. Diagnóstico sin costo con garantía de 90 días.', tag: 'Disponible', icon: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z' },
    { num: '02', name: 'Instalación de Redes', desc: 'Diseño e instalación de redes corporativas y domésticas. WiFi empresarial y cableado estructurado.', tag: 'Disponible', icon: 'M5 12.55a11 11 0 0 1 14.08 0 M8.53 16.11a6 6 0 0 1 6.95 0 M12 20h.01 M2 8.82a15 15 0 0 1 20 0' },
    { num: '03', name: 'Desarrollo Web & Apps', desc: 'Sitios web, tiendas en línea y aplicaciones móviles con diseño moderno y SEO optimizado.', tag: 'Disponible', icon: 'M16 18l6-6-6-6 M8 6l-6 6 6 6' },
    { num: '04', name: 'Soporte Técnico Remoto', desc: 'Asistencia en tiempo real. Mantenimiento preventivo y respaldo automatizado en la nube.', tag: 'Disponible', icon: 'M3 18v-6a9 9 0 0 1 18 0v6 M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z' },
  ];

  /** Todo lo que crea GSAP en esta sección se recoge aquí y se revierte al salir. */
  private ctx?: gsap.Context;

  constructor(private swarm: SwarmService, private motion: MotionPreferenceService) {}

  ngAfterViewInit(): void {
    this.ctx = gsap.context(() => {});

    // Durante este ciclo la sección anterior puede seguir en el DOM y desplazar
    // a la nueva. Se mide en el siguiente frame, cuando la vista ya está sola.
    requestAnimationFrame(() => {
      if (!this.ctx) return;
      this.ctx.add(() => {
        const sec = document.getElementById('sec2');
        if (!sec) return;

        // Si la sección ya está en pantalla (ruta directa), el trigger nunca cruzaría
        // su punto de entrada y el contenido quedaría oculto: se construye al instante.
        if (sec.getBoundingClientRect().top < window.innerHeight * 0.7) {
          this.buildSection();
          return;
        }

        ScrollTrigger.create({
          trigger: sec,
          start: 'top 70%',
          once: true,
          onEnter: () => this.buildSection(),
        });
      });
    });
  }

  buildSection(): void {
    if (this.built) return;
    this.built = true;

    // PASO A — label inmediato
    this.sectionLabel.nativeElement.classList.add('built');

    // PASO B — typewrite del título (delay 300ms)
    setTimeout(() => {
      if (!this.ctx) return;
      this.swarm.typewriteElement(this.sectionTitle.nativeElement, 2, () => {
        this.revealServiceRows();
      });
    }, 300);

    // Red de seguridad: si el typewrite se interrumpe (cursor ocupado), las filas
    // se revelan igual para que la sección no quede vacía.
    setTimeout(() => this.revealServiceRows(), 1200);
  }

  /** Revela las filas de servicios una sola vez, con trigger si están por debajo. */
  private revealServiceRows(): void {
    if (!this.serviceRows) return;
    this.serviceRows.forEach((row) => {
      const el = row.nativeElement;
      if (el.dataset['revealed'] === '1') return;
      if (el.getBoundingClientRect().top < window.innerHeight * 0.88) {
        this.revealRow(el);
        return;
      }
      this.ctx?.add(() => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top 88%',
          once: true,
          onEnter: () => this.revealRow(el),
        });
      });
    });
  }

  /** Revela una fila una sola vez, sin duplicar animaciones. */
  private revealRow(el: HTMLElement): void {
    if (el.dataset['revealed'] === '1') return;
    el.dataset['revealed'] = '1';

    const sw = this.swarm.getFreeCursors(3);
    this.swarm.sendToWork(sw, el, 40);
    const r = el.getBoundingClientRect();
    this.swarm.showSelBox(r.left, r.top, r.width, r.height, 0.3);
    setTimeout(() => {
      this.ctx?.add(() => {
        if (this.motion.reduced()) {
          gsap.set(el, { opacity: 1, x: 0 });
        } else {
          gsap.to(el, { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out' });
        }
      });
      el.classList.add('built');
      this.swarm.hideSelBox(0.1);
      this.swarm.disperseCursors(sw, 0.2);
    }, 350);
  }

  ngOnDestroy(): void {
    this.ctx?.revert();
    this.ctx = undefined;
  }
}
