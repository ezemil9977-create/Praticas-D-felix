import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { GsapAnimationService } from '../../shared/animations/gsap-animation.service';
import { ParticleHandle, createParticles } from '../../shared/particles/particles';

interface Destino {
  name: string;
  desc: string;
  region: string;
  img: string;
}

@Component({
  selector: 'app-seccion3',
  standalone: false,
  styleUrl: './seccion3.scss',
  templateUrl: './seccion3.html',
})
export class Seccion3 implements AfterViewInit, OnDestroy {
  @ViewChild('scroller') scrollerRef!: ElementRef<HTMLElement>;
  @ViewChild('particles') particlesRef!: ElementRef<HTMLCanvasElement>;

  private particles?: ParticleHandle;

  readonly destinos: Destino[] = [
    {
      name: 'Punta Cana',
      region: 'La Altagracia',
      desc: 'Playas de arena blanca y agua turquesa en el extremo este del país.',
      img: 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=800&q=80',
    },
    {
      name: 'Samaná',
      region: 'Samaná',
      desc: 'Bahías escondidas, cascadas y avistamiento de ballenas jorobadas.',
      img: 'https://images.unsplash.com/photo-1562832135-14a35d25edef?w=800&q=80',
    },
    {
      name: 'Santo Domingo',
      region: 'Distrito Nacional',
      desc: 'La Ciudad Colonial, primera de América, entre murallas y plazas.',
      img: 'https://images.unsplash.com/photo-1570197571499-166b36435e9f?w=800&q=80',
    },
    {
      name: 'Puerto Plata',
      region: 'Puerto Plata',
      desc: 'Costa atlántica, teleférico y el malecón de la novia del Atlántico.',
      img: 'https://images.unsplash.com/photo-1517760444937-f6397edcbbcd?w=800&q=80',
    },
  ];

  constructor(private readonly animations: GsapAnimationService) {}

  ngAfterViewInit(): void {
    const root = this.scrollerRef.nativeElement;
    this.animations.animateHero(root);
    this.animations.animateCards(root, root);
    this.particles = createParticles(this.particlesRef.nativeElement, '244, 99, 30');
  }

  ngOnDestroy(): void {
    this.particles?.destroy();
  }
}
