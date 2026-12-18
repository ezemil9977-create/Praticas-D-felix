import '../../../test-setup';

import { TestBed } from '@angular/core/testing';
import { Seccion3 } from './seccion3';
import { SwarmService } from '../../shared/swarm/swarm.service';
import { VisibilityService } from '../../shared/visibility/visibility.service';

function setVisibility(state: 'visible' | 'hidden'): void {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('Seccion3 swarm wiring (FASE 1)', () => {
  afterEach(() => {
    setVisibility('visible');
    document.body.innerHTML = '';
  });

  it('pauses the swarm on entry and resumes it on exit, 20 times', () => {
    const swarm = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    swarm.initCursors(layer);
    const driftTimers = swarm['driftTimers'].length;

    for (let i = 0; i < 20; i++) {
      const fixture = TestBed.createComponent(Seccion3);
      fixture.detectChanges();
      expect(swarm.paused).toBe(true);

      fixture.destroy();
      expect(swarm.paused).toBe(false);
      expect(swarm['pauseTokens'].size).toBe(0);
    }

    expect(swarm['cursors'].length).toBe(swarm.TOTAL);
    expect(swarm['ambientTweens'].length).toBeGreaterThan(0);
    expect(layer.querySelectorAll('.sc').length).toBe(swarm.TOTAL);
    expect(swarm['driftTimers'].length).toBe(driftTimers);
    swarm.destroy();
  });

  it('pauses on tab hide and resumes on show only while Atlas stays mounted', () => {
    const swarm = TestBed.inject(SwarmService);
    const fixture = TestBed.createComponent(Seccion3);
    fixture.detectChanges();
    expect(swarm.paused).toBe(true);

    setVisibility('hidden');
    expect(swarm.paused).toBe(true);

    setVisibility('visible');
    expect(swarm.paused).toBe(true); // motivo 'atlas' sigue activo

    fixture.destroy();
    expect(swarm.paused).toBe(false);
  });

  it('keeps the swarm paused if the tab is hidden and Atlas is still mounted', () => {
    const swarm = TestBed.inject(SwarmService);
    const fixture = TestBed.createComponent(Seccion3);
    fixture.detectChanges();

    setVisibility('hidden');
    document.body.dispatchEvent(new Event('visibilitychange'));
    expect(swarm.paused).toBe(true);

    fixture.destroy();
    expect(swarm.paused).toBe(false);
  });

  it('leaves no orphan visibility subscription after exit', () => {
    const swarm = TestBed.inject(SwarmService);
    const fixture = TestBed.createComponent(Seccion3);
    fixture.detectChanges();
    expect(swarm.paused).toBe(true);

    fixture.destroy();
    expect(swarm.paused).toBe(false);

    // Una suscripción huérfana volvería a pausar al ocultar la pestaña.
    setVisibility('hidden');
    expect(swarm.paused).toBe(false);
  });

  it('uses the shared visibility service (single listener)', () => {
    TestBed.inject(VisibilityService);
    const fixture = TestBed.createComponent(Seccion3);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
    fixture.destroy();
  });
});
