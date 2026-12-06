import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { GsapAnimationService } from '../../shared/animations/gsap-animation.service';
import { ParticleHandle, createParticles } from '../../shared/particles/particles';

interface Area {
  num: string;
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
  @ViewChild('scroller') scrollerRef!: ElementRef<HTMLElement>;
  @ViewChild('particles') particlesRef!: ElementRef<HTMLCanvasElement>;

  private particles?: ParticleHandle;

  readonly areas: Area[] = [
    {
      num: '01',
      name: 'Administración',
      desc: 'Gestión empresarial, contabilidad y emprendimiento para dirigir organizaciones con criterio.',
    },
    {
      num: '02',
      name: 'Informática',
      desc: 'Desarrollo de software, bases de datos y soporte técnico con enfoque en proyectos reales.',
    },
    {
      num: '03',
      name: 'Electrónica',
      desc: 'Circuitos, automatización y mantenimiento de equipos industriales y de consumo.',
    },
    {
      num: '04',
      name: 'Construcción',
      desc: 'Dibujo técnico, instalaciones y supervisión de obra con estándares de seguridad.',
    },
    {
      num: '05',
      name: 'Hotelería',
      desc: 'Servicio de sala, cocina y atención al huésped para el turismo dominicano.',
    },
    {
      num: '06',
      name: 'Salud',
      desc: 'Atención primaria, primeros auxilios y promoción de la salud comunitaria.',
    },
  ];

  constructor(private readonly animations: GsapAnimationService) {}

  ngAfterViewInit(): void {
    const root = this.scrollerRef.nativeElement;
    this.animations.animateHero(root);
    this.animations.animateCards(root, root);
    this.particles = createParticles(this.particlesRef.nativeElement, '33, 150, 243');
  }

  ngOnDestroy(): void {
    this.particles?.destroy();
  }
}
