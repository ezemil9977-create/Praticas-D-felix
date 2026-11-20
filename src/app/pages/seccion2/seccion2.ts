import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { GsapAnimationService } from '../../shared/animations/gsap-animation.service';
import { ParticleHandle, createParticles } from '../../shared/particles/particles';

interface Servicio {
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
  @ViewChild('scroller') scrollerRef!: ElementRef<HTMLElement>;
  @ViewChild('particles') particlesRef!: ElementRef<HTMLCanvasElement>;

  private particles?: ParticleHandle;

  readonly servicios: Servicio[] = [
    {
      num: '01',
      name: 'Reparación de equipos',
      desc: 'Diagnóstico y reparación de laptops, PC y móviles. Cambio de piezas originales con garantía de 90 días.',
      tag: 'Disponible',
    },
    {
      num: '02',
      name: 'Redes y conectividad',
      desc: 'Instalación de redes cableadas e inalámbricas, configuración de routers y puntos de acceso.',
      tag: 'Disponible',
    },
    {
      num: '03',
      name: 'Desarrollo web',
      desc: 'Sitios y aplicaciones a medida: catálogos, tiendas en línea y sistemas de gestión interna.',
      tag: 'Disponible',
    },
    {
      num: '04',
      name: 'Soporte remoto',
      desc: 'Asistencia a distancia en menos de 24 horas para software, correo corporativo y respaldos.',
      tag: 'Disponible',
    },
  ];

  constructor(private readonly animations: GsapAnimationService) {}

  ngAfterViewInit(): void {
    const root = this.scrollerRef.nativeElement;
    this.animations.animateHero(root);
    this.animations.animateCards(root, root);
    this.particles = createParticles(this.particlesRef.nativeElement, '82, 183, 136');
  }

  ngOnDestroy(): void {
    this.particles?.destroy();
  }
}
