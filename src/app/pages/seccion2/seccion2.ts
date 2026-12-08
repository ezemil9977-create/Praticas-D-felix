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
    { num: '01', name: 'Reparación & Diagnóstico', desc: 'Reparación profesional de laptops, PCs, smartphones. Diagnóstico sin costo con garantía de 90 días.', tag: 'Disponible' },
    { num: '02', name: 'Instalación de Redes', desc: 'Diseño e instalación de redes corporativas y domésticas. WiFi empresarial y cableado estructurado.', tag: 'Disponible' },
    { num: '03', name: 'Desarrollo Web & Apps', desc: 'Sitios web, tiendas en línea y aplicaciones móviles con diseño moderno y SEO optimizado.', tag: 'Disponible' },
    { num: '04', name: 'Soporte Técnico Remoto', desc: 'Asistencia en tiempo real. Mantenimiento preventivo y backup automatizado en la nube.', tag: 'Disponible' },
  ];

  constructor(private swarm: SwarmService, private motion: MotionPreferenceService) {}

  ngAfterViewInit(): void {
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
  }

  buildSection(): void {
    if (this.built) return;
    this.built = true;

    // PASO A — label inmediato
    this.sectionLabel.nativeElement.classList.add('built');

    // PASO B — typewrite del título (delay 300ms)
    setTimeout(() => {
      this.swarm.typewriteElement(this.sectionTitle.nativeElement, 2, () => {
        // PASO C — cada service-row: trigger si está por debajo, reveal inmediato si ya se ve.
        this.serviceRows.forEach((row) => {
          const el = row.nativeElement;
          if (el.getBoundingClientRect().top < window.innerHeight * 0.88) {
            this.revealRow(el);
            return;
          }
          ScrollTrigger.create({
            trigger: el,
            start: 'top 88%',
            once: true,
            onEnter: () => this.revealRow(el),
          });
        });
      });
    }, 300);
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
      if (this.motion.reduced()) {
        gsap.set(el, { opacity: 1, x: 0 });
      } else {
        gsap.to(el, { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out' });
      }
      el.classList.add('built');
      this.swarm.hideSelBox(0.1);
      this.swarm.disperseCursors(sw, 0.2);
    }, 350);
  }

  ngOnDestroy(): void {
    ScrollTrigger.getAll().forEach((t) => t.kill());
  }
}