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
  video: string;
  poster: string;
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
  @ViewChild('reelCard') reelCard?: ElementRef<HTMLElement>;
  @ViewChild('reelVideo') reelVideo?: ElementRef<HTMLVideoElement>;

  built = false;

  destinos: Destino[] = [
    { name: 'Punta Cana', sub: 'Playa Bávaro · La Altagracia', pill: 'Popular', video: 'assets/media/destinos/punta-cana.mp4', poster: 'assets/media/destinos/punta-cana.jpg' },
    { name: 'Samaná', sub: 'Los Haitises · El Limón', pill: 'Natural', video: 'assets/media/destinos/samana.mp4', poster: 'assets/media/destinos/samana.jpg' },
    { name: 'Santo Domingo', sub: 'Zona Colonial · Malecón', pill: 'Cultural', video: 'assets/media/destinos/santo-domingo.mp4', poster: 'assets/media/destinos/santo-domingo.jpg' },
    { name: 'Puerto Plata', sub: 'Teleférico · Playa Dorada', pill: 'Aventura', video: 'assets/media/destinos/puerto-plata.mp4', poster: 'assets/media/destinos/puerto-plata.jpg' },
  ];

  reelVideoSrc = 'assets/media/explora-reel.mp4';
  reelPoster = 'assets/media/explora-reel.jpg';
  hasAudio = false;
  soundOn = false;

  private destObserver?: IntersectionObserver;
  private reelObserver?: IntersectionObserver;

  constructor(private swarm: SwarmService, private motion: MotionPreferenceService) {}

  ngAfterViewInit(): void {
    const sec = document.getElementById('sec3');
    if (!sec) return;

    if (sec.getBoundingClientRect().top < window.innerHeight * 0.7) {
      this.buildSection();
    } else {
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 70%',
        once: true,
        onEnter: () => this.buildSection(),
      });
    }

    // Touch: play/pause destino videos on viewport
    if ('IntersectionObserver' in window) {
      this.destObserver = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          const v = e.target.querySelector('video') as HTMLVideoElement | null;
          if (!v) return;
          if (e.isIntersecting && e.intersectionRatio >= 0.6) {
            v.play().catch(() => {});
          } else {
            v.pause();
            v.currentTime = 0;
          }
        });
      }, { threshold: 0.6 });
      this.destinoCards.forEach((c) => this.destObserver?.observe(c.nativeElement));

      if (this.reelCard) {
        this.reelObserver = new IntersectionObserver((entries) => {
          entries.forEach((e) => {
            const v = this.reelVideo?.nativeElement;
            if (!v) return;
            if (e.isIntersecting) v.play().catch(() => {});
            else v.pause();
          });
        }, { threshold: 0.4 });
        this.reelObserver.observe(this.reelCard.nativeElement);
      }
    }
  }

  buildSection(): void {
    if (this.built) return;
    this.built = true;

    this.sectionLabel.nativeElement.classList.add('built');

    setTimeout(() => {
      this.swarm.typewriteElement(this.sectionTitle.nativeElement, 4, () => {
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

  playVideo(e: Event): void {
    const v = (e.currentTarget as HTMLElement).querySelector('video') as HTMLVideoElement | null;
    v?.play().catch(() => {});
  }

  pauseVideo(e: Event): void {
    const v = (e.currentTarget as HTMLElement).querySelector('video') as HTMLVideoElement | null;
    if (v) { v.pause(); v.currentTime = 0; }
  }

  toggleSound(): void {
    const v = this.reelVideo?.nativeElement;
    if (!v) return;
    this.soundOn = !this.soundOn;
    v.muted = !this.soundOn;
  }

  ngOnDestroy(): void {
    this.destObserver?.disconnect();
    this.reelObserver?.disconnect();
    ScrollTrigger.getAll().forEach((t) => t.kill());
  }
}