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
    { name: 'Punta Cana', sub: 'Playa Bávaro · La Altagracia', pill: 'Popular', img: 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=800&q=80' },
    { name: 'Samaná', sub: 'Los Haitises · El Limón', pill: 'Natural', img: 'https://images.unsplash.com/photo-1562832135-14a35d25edef?w=800&q=80' },
    { name: 'Santo Domingo', sub: 'Zona Colonial · Malecón', pill: 'Cultural', img: 'https://images.unsplash.com/photo-1570197571499-166b36435e9f?w=800&q=80' },
    { name: 'Puerto Plata', sub: 'Teleférico · Playa Dorada', pill: 'Aventura', img: 'https://images.unsplash.com/photo-1517760444937-f6397edcbbcd?w=800&q=80' },
  ];

  constructor(private swarm: SwarmService, private motion: MotionPreferenceService) {}

  ngAfterViewInit(): void {
    const sec = document.getElementById('sec3');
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
      this.swarm.typewriteElement(this.sectionTitle.nativeElement, 4, () => {
        // PASO C — cada destino-card con ScrollTrigger
        this.destinoCards.forEach((card) => {
          ScrollTrigger.create({
            trigger: card.nativeElement,
            start: 'top 88%',
            once: true,
            onEnter: () => {
              const cw = this.swarm.getFreeCursors(2);
              this.swarm.sendToWork(cw, card.nativeElement, 30);
              const r = card.nativeElement.getBoundingClientRect();
              this.swarm.showSelBox(r.left, r.top, r.width, r.height, 0.3);
              setTimeout(() => {
                if (this.motion.reduced()) {
                  gsap.set(card.nativeElement, { opacity: 1 });
                } else {
                  gsap.to(card.nativeElement, { opacity: 1, duration: 0.5, ease: 'power3.out' });
                }
                card.nativeElement.classList.add('built');
                this.swarm.hideSelBox(0.1);
                this.swarm.disperseCursors(cw, 0.2);
              }, 300);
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