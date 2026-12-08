import { AfterViewInit, Component, ElementRef, OnDestroy, QueryList, ViewChild, ViewChildren } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SwarmService } from '../../shared/swarm/swarm.service';
import { MotionPreferenceService } from '../../shared/motion/motion-preference.service';

gsap.registerPlugin(ScrollTrigger);

interface Area {
  name: string;
  desc: string;
  img: string;
  alt: string;
  position: string;
}

@Component({
  selector: 'app-seccion1',
  standalone: false,
  styleUrl: './seccion1.scss',
  templateUrl: './seccion1.html',
})
export class Seccion1 implements AfterViewInit, OnDestroy {
  @ViewChild('eyebrow') eyebrow!: ElementRef<HTMLElement>;
  @ViewChild('heroTitle') heroTitle!: ElementRef<HTMLElement>;
  @ViewChild('heroBody') heroBody!: ElementRef<HTMLElement>;
  @ViewChild('heroCta') heroCta!: ElementRef<HTMLElement>;
  @ViewChildren('areaCard') areaCards!: QueryList<ElementRef<HTMLElement>>;
  @ViewChild('videoCard') videoCard?: ElementRef<HTMLElement>;
  @ViewChild('mapContainer') mapContainer?: ElementRef<HTMLElement>;

  built = false;

  areas: Area[] = [
    {
      name: 'Informática',
      desc: 'Desarrollo de software, redes y manejo de sistemas informáticos.',
      img: '/media/areas/informatica.jpg',
      alt: 'Estudiantes trabajando con computadoras en una sala de informática',
      position: 'center 45%',
    },
    {
      name: 'Enfermería',
      desc: 'Cuidados básicos de enfermería, primeros auxilios y promoción de la salud.',
      img: '/media/areas/enfermeria.jpg',
      alt: 'Estudiantes de enfermería durante una práctica de atención al paciente',
      position: 'center 40%',
    },
    {
      name: 'Gestión',
      desc: 'Organización administrativa, procesos empresariales y atención al cliente.',
      img: '/media/areas/gestion.jpg',
      alt: 'Personas trabajando en una reunión de gestión administrativa',
      position: 'center 50%',
    },
    {
      name: 'Mercadeo',
      desc: 'Estrategias comerciales, comunicación y promoción de productos y servicios.',
      img: '/media/areas/mercadeo.jpg',
      alt: 'Equipo de mercadeo durante una reunión de trabajo con computadoras',
      position: 'center 45%',
    },
    {
      name: 'Muebles',
      desc: 'Diseño, elaboración y acabado de mobiliario en el taller.',
      img: '/media/areas/muebles.jpg',
      alt: 'Carpintero trabajando la madera en un taller de muebles',
      position: 'center 55%',
    },
    {
      name: 'Moda',
      desc: 'Diseño y confección de prendas, patronaje y manejo de máquinas de coser.',
      img: '/media/areas/moda.jpg',
      alt: 'Persona confeccionando una prenda con máquina de coser en un taller',
      position: 'center 40%',
    },
  ];

  constructor(private swarm: SwarmService, private motion: MotionPreferenceService) {}

  ngAfterViewInit(): void {
    const sec = document.getElementById('sec1');
    if (sec) {
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 70%',
        once: true,
        onEnter: () => this.buildSection(),
      });

      // Si la sección ya está en pantalla (carga directa o vuelta desde otra
      // ruta), ScrollTrigger puede no emitir onEnter y el hero quedaría oculto.
      // Se aplaza para que App haya inicializado los cursores del enjambre.
      if (sec.getBoundingClientRect().top < window.innerHeight * 0.7) {
        setTimeout(() => this.buildSection(), 0);
      }
    }

    if (this.videoCard) {
      ScrollTrigger.create({
        trigger: this.videoCard.nativeElement,
        start: 'top 85%',
        once: true,
        onEnter: () => this.swarm.buildElement(this.videoCard!.nativeElement, 'media', '#2196f3'),
      });
    }
    if (this.mapContainer) {
      ScrollTrigger.create({
        trigger: this.mapContainer.nativeElement,
        start: 'top 85%',
        once: true,
        onEnter: () => this.swarm.buildElement(this.mapContainer!.nativeElement, 'map', '#2196f3'),
      });
    }

    // En movimiento reducido las tarjetas deben verse desde el inicio.
    if (this.motion.reduced()) {
      this.areaCards.forEach((card) => {
        gsap.set(card.nativeElement, { opacity: 1, y: 0 });
      });
    }
  }

  buildSection(): void {
    if (this.built) return;
    this.built = true;

    // PASO A — eyebrow
    const ew = this.swarm.getFreeCursors(2);
    this.swarm.sendToWork(ew, this.eyebrow.nativeElement, 30);
    setTimeout(() => this.eyebrow.nativeElement.classList.add('built'), 400);
    this.swarm.disperseCursors(ew, 0.1);

    // PASO B — título typewrite (delay 500ms)
    setTimeout(() => {
      this.swarm.typewriteElement(this.heroTitle.nativeElement, 0, () => {
        const r = this.heroTitle.nativeElement.getBoundingClientRect();
        this.swarm.showSelBox(r.left - 8, r.top - 8, r.width + 16, r.height + 16, 0.3);
        setTimeout(() => this.swarm.hideSelBox(0), 600);

        setTimeout(() => {
          // PASO C — body
          const bw = this.swarm.getFreeCursors(3);
          this.swarm.sendToWork(bw, this.heroBody.nativeElement, 50);
          this.heroBody.nativeElement.classList.add('built');
          this.swarm.disperseCursors(bw, 0.3);

          // PASO D — cta (delay 500ms más)
          setTimeout(() => {
            this.heroCta.nativeElement.classList.add('built');
          }, 500);
        }, 300);
      });
    }, 500);

    // Red de seguridad: si el typewrite se interrumpe (cursor ocupado), el
    // titular quedaría invisible; se completa en cuanto deja de avanzar.
    this.ensureHeroVisible();

    // PASO E — cards
    this.areaCards.forEach((cardRef) => {
      ScrollTrigger.create({
        trigger: cardRef.nativeElement,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          const cw = this.swarm.getFreeCursors(2);
          this.swarm.sendToWork(cw, cardRef.nativeElement, 30);
          const r = cardRef.nativeElement.getBoundingClientRect();
          this.swarm.showSelBox(r.left, r.top, r.width, r.height, 0.25);
          setTimeout(() => {
            if (this.motion.reduced()) {
              gsap.set(cardRef.nativeElement, { opacity: 1, y: 0 });
            } else {
              gsap.to(cardRef.nativeElement, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' });
            }
            this.swarm.hideSelBox(0.1);
            this.swarm.disperseCursors(cw, 0.2);
          }, 300);
        },
      });
    });
  }

  /** Vigila el typewrite y lo completa si deja de avanzar. */
  private ensureHeroVisible(): void {
    const chars = Array.from(
      this.heroTitle.nativeElement.querySelectorAll<HTMLElement>('.char')
    );
    const start = Date.now();
    let lastVisible = -1;
    let stalled = 0;

    const tick = window.setInterval(() => {
      const visible = chars.filter((ch) => getComputedStyle(ch).opacity !== '0').length;
      stalled = visible === lastVisible ? stalled + 1 : 0;
      lastVisible = visible;

      const done = visible === chars.length && stalled > 0;
      const aborted = Date.now() - start > 2000 && stalled >= 3;

      if (!done && !aborted) {
        return;
      }

      window.clearInterval(tick);
      if (!done) {
        chars.forEach((ch) => gsap.set(ch, { yPercent: 0, opacity: 1 }));
      }
      this.heroBody.nativeElement.classList.add('built');
      this.heroCta.nativeElement.classList.add('built');
    }, 400);
  }

  ngOnDestroy(): void {
    ScrollTrigger.getAll().forEach((t) => t.kill());
  }
}
