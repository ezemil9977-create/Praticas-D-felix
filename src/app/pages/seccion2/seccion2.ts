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
    if (sec) {
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 70%',
        once: true,
        onEnter: () => this.buildSection(),
      });
    }
  }

  buildSection(): void {
    if (this.built) return;
    this.built = true;

    // PASO A — label inmediato
    this.sectionLabel.nativeElement.classList.add('built');

    // PASO B — typewrite del título (delay 300ms)
    setTimeout(() => {
      this.swarm.typewriteElement(this.sectionTitle.nativeElement, 2, () => {
        // PASO C — cada service-row con ScrollTrigger
        this.serviceRows.forEach((row) => {
          ScrollTrigger.create({
            trigger: row.nativeElement,
            start: 'top 88%',
            once: true,
            onEnter: () => {
              const sw = this.swarm.getFreeCursors(3);
              this.swarm.sendToWork(sw, row.nativeElement, 40);
              const r = row.nativeElement.getBoundingClientRect();
              this.swarm.showSelBox(r.left, r.top, r.width, r.height, 0.3);
              setTimeout(() => {
                if (this.motion.reduced()) {
                  gsap.set(row.nativeElement, { opacity: 1, x: 0 });
                } else {
                  gsap.to(row.nativeElement, { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out' });
                }
                row.nativeElement.classList.add('built');
                this.swarm.hideSelBox(0.1);
                this.swarm.disperseCursors(sw, 0.2);
              }, 350);
            },
          });
        });
      });
    }, 300);
  }

  ngOnDestroy(): void {
    ScrollTrigger.getAll().forEach((t) => t.kill());
  }
}