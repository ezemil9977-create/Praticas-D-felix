import { AfterViewInit, Component, ElementRef, OnDestroy, QueryList, ViewChild, ViewChildren } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SwarmService } from '../../shared/swarm/swarm.service';
import { MotionPreferenceService } from '../../shared/motion/motion-preference.service';

gsap.registerPlugin(ScrollTrigger);

interface Destino {
  name: string;
  sub: string;
  pill: string;
  img: string;
}

@Component({
  selector: 'app-seccion3',
  standalone: false,
  styleUrl: './seccion3.scss',
  templateUrl: './seccion3.html',
})
export class Seccion3 implements AfterViewInit, OnDestroy {
  @ViewChild('sectionLabel') sectionLabel!: ElementRef<HTMLElement>;
  @ViewChild('sectionTitle') sectionTitle!: ElementRef<HTMLElement>;
  @ViewChildren('destinoCard') destinoCards!: QueryList<ElementRef<HTMLElement>>;

  built = false;

  destinos: Destino[] = [
    { name: 'Punta Cana', sub: 'Playa Bávaro · La Altagracia', pill: 'Popular', img: 'media/destinos/puntacana.jpg' },
    { name: 'Samaná', sub: 'Los Haitises · El Limón', pill: 'Natural', img: 'media/destinos/samana.jpg' },
    { name: 'Santo Domingo', sub: 'Zona Colonial · Malecón', pill: 'Cultural', img: 'media/destinos/santodomingo.jpg' },
    { name: 'Puerto Plata', sub: 'Teleférico · Playa Dorada', pill: 'Aventura', img: 'media/destinos/puertoplata.jpg' },
  ];

  constructor(private swarm: SwarmService, private motion: MotionPreferenceService) {}

  ngAfterViewInit(): void {
    const sec = document.getElementById('sec3');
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
      this.swarm.typewriteElement(this.sectionTitle.nativeElement, 4, () => {
        // PASO C — cada destino-card: trigger si está por debajo, reveal inmediato si ya se ve.
        this.destinoCards.forEach((card) => {
          const el = card.nativeElement;
          if (el.getBoundingClientRect().top < window.innerHeight * 0.88) {
            this.revealCard(el);
            return;
          }
          ScrollTrigger.create({
            trigger: el,
            start: 'top 88%',
            once: true,
            onEnter: () => this.revealCard(el),
          });
        });
      });
    }, 300);
  }

  /** Revela una tarjeta una sola vez, sin duplicar animaciones. */
  private revealCard(el: HTMLElement): void {
    if (el.dataset['revealed'] === '1') return;
    el.dataset['revealed'] = '1';

    const cw = this.swarm.getFreeCursors(2);
    this.swarm.sendToWork(cw, el, 30);
    const r = el.getBoundingClientRect();
    this.swarm.showSelBox(r.left, r.top, r.width, r.height, 0.3);
    setTimeout(() => {
      if (this.motion.reduced()) {
        gsap.set(el, { opacity: 1 });
      } else {
        gsap.to(el, { opacity: 1, duration: 0.5, ease: 'power3.out' });
      }
      el.classList.add('built');
      this.swarm.hideSelBox(0.1);
      this.swarm.disperseCursors(cw, 0.2);
    }, 300);
  }

  ngOnDestroy(): void {
    ScrollTrigger.getAll().forEach((t) => t.kill());
  }
}