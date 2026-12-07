import { AfterViewInit, Component, ElementRef, OnDestroy, QueryList, ViewChild, ViewChildren } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SwarmService } from '../../shared/swarm/swarm.service';
import { MotionPreferenceService } from '../../shared/motion/motion-preference.service';

gsap.registerPlugin(ScrollTrigger);

interface Area {
  name: string;
  desc: string;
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

  built = false;

  areas: Area[] = [
    { name: 'Administración', desc: 'Gestión empresarial, contabilidad y procesos organizacionales modernos.' },
    { name: 'Informática', desc: 'Desarrollo de software, redes y sistemas de información tecnológica.' },
    { name: 'Electrónica', desc: 'Automatización, robótica y mantenimiento de equipos electrónicos.' },
    { name: 'Construcción', desc: 'Diseño civil, lectura de planos y técnicas de edificación modernas.' },
    { name: 'Hotelería', desc: 'Gestión turística, gastronomía y atención al cliente de excelencia.' },
    { name: 'Salud', desc: 'Auxiliar de enfermería, primeros auxilios y promoción de la salud.' },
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

  ngOnDestroy(): void {
    ScrollTrigger.getAll().forEach((t) => t.kill());
  }
}