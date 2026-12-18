import { AfterViewInit, Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { SwarmService } from '../../shared/swarm/swarm.service';
import { VisibilityService } from '../../shared/visibility/visibility.service';
import { AtlasGlobe } from './atlas/atlas-globe';

/**
 * Sección `/seccion3`. El título e identidad viven ahora en la barra superior
 * de Atlas de Luz (dentro de `app-atlas-globe`). Esta sección solo monta el
 * atlas y pausa/reanuda el enjambre del sitio mientras está visible.
 */
@Component({
  selector: 'app-seccion3',
  standalone: true,
  imports: [CommonModule, AtlasGlobe],
  styleUrl: './seccion3.scss',
  templateUrl: './seccion3.html',
})
export class Seccion3 implements AfterViewInit, OnDestroy {
  /** Escucha de visibilidad de la pestaña; se cancela al salir. */
  private visibilitySub?: Subscription;

  constructor(
    private swarm: SwarmService,
    private visibility: VisibilityService
  ) {}

  ngAfterViewInit(): void {
    // DT-04: en Atlas el enjambre queda pausado hasta salir de la sección.
    this.swarm.pause('atlas');
    this.visibilitySub = this.visibility.visible$.subscribe((visible) => {
      if (visible) this.swarm.resume('hidden');
      else this.swarm.pause('hidden');
    });
  }

  ngOnDestroy(): void {
    this.visibilitySub?.unsubscribe();
    this.visibilitySub = undefined;
    // Libera los motivos propios; el enjambre solo se reanuda si no queda ninguno.
    this.swarm.resume('hidden');
    this.swarm.resume('atlas');
  }
}
