import '../../../../../test-setup';

import { PerspectiveCamera } from 'three';
import {
  CANONICAL_DISTANCE,
  FRAMING_MARGIN,
  PLANET_MIN_DISTANCE,
  PlanetControls,
  fitDistanceForAspect,
  fitDistanceForViewport,
} from './planet-controls';

/** Radio proyectado del disco en píxeles (fórmula de la auditoría H-02). */
function projectedRadiusPx(aspect: number, fovDeg: number, distance: number): number {
  const height = 1;
  const width = aspect * height;
  const half = height / 2;
  const r = (half * Math.tan(Math.asin(1 / distance))) / Math.tan((fovDeg * Math.PI) / 360);
  return r / (Math.min(width, height) / 2);
}

function settle(controls: PlanetControls, steps = 80): void {
  for (let i = 0; i < steps; i++) controls.update();
}

describe('PlanetControls', () => {
  function create() {
    const camera = new PerspectiveCamera(42, 1, 0.1, 100);
    const element = document.createElement('div');
    document.body.appendChild(element);
    const controls = new PlanetControls(camera, element, { damping: false });
    return { camera, element, controls };
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('starts at the initial distance and places the camera', () => {
    const { camera, controls } = create();
    expect(camera.position.length()).toBeCloseTo(2.6, 1);
    controls.dispose();
  });

  it('se acerca sin atravesar la superficie ni la capa de nubes (radio 1.012)', () => {
    const { camera, element, controls } = create();
    for (let i = 0; i < 80; i++) {
      element.dispatchEvent(new WheelEvent('wheel', { deltaY: -200, cancelable: true }));
    }
    settle(controls);
    const d = camera.position.length();
    expect(d).toBeCloseTo(PLANET_MIN_DISTANCE, 3);
    expect(d).toBeGreaterThan(1.012); // nunca dentro de la superficie ni de las nubes
    expect(d).toBeGreaterThan(1.035); // nunca dentro del halo atmosférico (radio 1.035)
    // Al alejarse vuelve a funcionar.
    for (let i = 0; i < 10; i++) {
      element.dispatchEvent(new WheelEvent('wheel', { deltaY: 200, cancelable: true }));
    }
    settle(controls);
    expect(camera.position.length()).toBeGreaterThan(d);
    controls.dispose();
  });

  it('zooms in and stops at the minimum distance', () => {
    const { camera, element, controls } = create();
    for (let i = 0; i < 60; i++) {
      element.dispatchEvent(new WheelEvent('wheel', { deltaY: -200, cancelable: true }));
    }
    settle(controls);
    expect(camera.position.length()).toBeGreaterThanOrEqual(1.15 - 1e-6);
    expect(camera.position.length()).toBeLessThan(1.25);
    controls.dispose();
  });

  it('zooms out and stops at the maximum distance', () => {
    const { camera, element, controls } = create();
    for (let i = 0; i < 200; i++) {
      element.dispatchEvent(new WheelEvent('wheel', { deltaY: 200, cancelable: true }));
    }
    settle(controls, 200);
    expect(camera.position.length()).toBeLessThanOrEqual(4.0 + 1e-6);
    expect(camera.position.length()).toBeGreaterThan(3.9);
    controls.dispose();
  });

  it('rotates the camera on pointer drag', () => {
    const { camera, element, controls } = create();
    const before = camera.position.clone();
    element.dispatchEvent(
      new PointerEvent('pointerdown', { pointerId: 1, clientX: 0, clientY: 0, bubbles: true })
    );
    element.dispatchEvent(
      new PointerEvent('pointermove', { pointerId: 1, clientX: 200, clientY: 40, bubbles: true })
    );
    element.dispatchEvent(
      new PointerEvent('pointerup', { pointerId: 1, clientX: 200, clientY: 40, bubbles: true })
    );
    settle(controls);
    expect(camera.position.distanceTo(before)).toBeGreaterThan(0.05);
    controls.dispose();
  });

  it('clamps the pitch so the camera never crosses the poles', () => {
    const { camera, element, controls } = create();
    element.dispatchEvent(
      new PointerEvent('pointerdown', { pointerId: 2, clientX: 0, clientY: 0, bubbles: true })
    );
    for (let i = 1; i <= 40; i++) {
      element.dispatchEvent(
        new PointerEvent('pointermove', { pointerId: 2, clientX: 0, clientY: i * 50, bubbles: true })
      );
    }
    element.dispatchEvent(
      new PointerEvent('pointerup', { pointerId: 2, clientX: 0, clientY: 2000, bubbles: true })
    );
    settle(controls, 300);
    expect(Math.abs(camera.position.y)).toBeLessThanOrEqual(4.4 + 1e-6);
    expect(camera.position.length()).toBeGreaterThan(1);
    controls.dispose();
  });

  it('stops reacting after dispose', () => {
    const { camera, element, controls } = create();
    controls.dispose();
    const before = camera.position.clone();
    element.dispatchEvent(new WheelEvent('wheel', { deltaY: -300, cancelable: true }));
    expect(controls.update()).toBe(false);
    expect(camera.position.distanceTo(before)).toBe(0);
  });

  describe('encuadre adaptativo (H-02 / K-2 opción C)', () => {
    const FOV = 42;
    const CASES = [
      { name: '1920×1080 (canvas 1728×848)', aspect: 1728 / 848 },
      { name: '1366×768 (canvas 1229×571)', aspect: 1229 / 571 },
      { name: '900×1200 (canvas 810×1003)', aspect: 810 / 1003 },
      { name: '834×1112 (canvas 751×920)', aspect: 751 / 920 },
      { name: '390×844 (canvas 350×589)', aspect: 350 / 589 },
    ];

    it('fits the whole disc inside the short side with a 4 % margin', () => {
      for (const c of CASES) {
        const distance = Math.max(CANONICAL_DISTANCE, fitDistanceForAspect(c.aspect, FOV));
        const ratio = projectedRadiusPx(c.aspect, FOV, distance);
        expect(ratio, c.name).toBeCloseTo(1 - FRAMING_MARGIN, 3);
        expect(ratio, c.name).toBeLessThanOrEqual(1 - FRAMING_MARGIN + 1e-6);
      }
    });

    it('keeps the planet protagonist on landscape and grows only in portrait', () => {
      const landscape = fitDistanceForAspect(1728 / 848, FOV);
      const portrait = fitDistanceForAspect(350 / 589, FOV);
      expect(landscape).toBeCloseTo(2.892, 2);
      expect(portrait).toBeGreaterThan(4);
      expect(portrait).toBeLessThan(5);
    });

    it('reframes on aspect change and restores the canonical framing', () => {
      const { camera, controls } = create();
      controls.setAspectRatio(350 / 589);
      settle(controls);
      const portraitDistance = camera.position.length();
      expect(portraitDistance).toBeCloseTo(fitDistanceForAspect(350 / 589, FOV), 2);

      controls.setAspectRatio(1728 / 848);
      settle(controls);
      expect(camera.position.length()).toBeCloseTo(fitDistanceForAspect(1728 / 848, FOV), 2);
      controls.dispose();
    });

    it('preserves the user zoom offset across a resize', () => {
      const { camera, element, controls } = create();
      controls.setAspectRatio(1728 / 848);
      settle(controls);
      const base = camera.position.length();
      for (let i = 0; i < 5; i++) {
        element.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, cancelable: true }));
      }
      settle(controls);
      const zoomed = camera.position.length();
      const offset = zoomed - base;
      expect(offset).toBeGreaterThan(0.1);

      controls.setAspectRatio(350 / 589);
      settle(controls);
      expect(camera.position.length() - fitDistanceForAspect(350 / 589, FOV)).toBeCloseTo(
        offset,
        2
      );
      controls.dispose();
    });
  });

  describe('hoja inferior: franja reservada y reencuadre (N-10)', () => {
    const FOV = 42;
    // Tablet vertical 900×1200: canvas 810×1003 y hoja de 373 px.
    const W = 810;
    const H = 1003;
    const SHEET = 373;

    it('coincide con fitDistanceForAspect cuando no hay franja', () => {
      for (const aspect of [1728 / 848, 350 / 589, 810 / 1003]) {
        const a = fitDistanceForViewport(aspect * 1000, 1000, FOV, 0);
        const b = fitDistanceForAspect(aspect, FOV);
        expect(a).toBeCloseTo(b, 6);
      }
    });

    it('aleja la cámara para que el disco quepa sobre la hoja y lo restaura al plegar', () => {
      // Con amortiguación (modo normal): la transición es suave, no un salto.
      const camera = new PerspectiveCamera(42, 1, 0.1, 100);
      const element = document.createElement('div');
      document.body.appendChild(element);
      const controls = new PlanetControls(camera, element, { damping: true });
      controls.setViewport(W, H, 0);
      settle(controls);
      const base = camera.position.length();
      const yOffsetBase = camera.view && camera.view.enabled ? 1 : 0;

      controls.setBottomInset(SHEET);
      // Animación suave: el primer paso avanza una fracción del camino (18 %),
      // no salta al destino.
      controls.update();
      const trasUnPaso = camera.position.length();
      const destino = fitDistanceForViewport(W, H, FOV, SHEET);
      expect(trasUnPaso).toBeGreaterThan(base);
      expect(trasUnPaso).toBeLessThan(base + (destino - base) * 0.3);
      settle(controls, 120);
      const abierto = camera.position.length();
      expect(abierto).toBeCloseTo(fitDistanceForViewport(W, H, FOV, SHEET), 2);
      // Ventana de proyección: sube media franja sin deformar el planeta.
      expect(camera.view?.enabled).toBe(true);
      expect(camera.view?.offsetY).toBeCloseTo(SHEET, 1);
      expect(camera.view?.fullHeight).toBeCloseTo(H + SHEET, 1);
      expect(yOffsetBase).toBe(0);

      controls.setBottomInset(0);
      settle(controls, 120);
      expect(camera.position.length()).toBeCloseTo(base, 3);
      expect(camera.view?.enabled).toBe(false);
      expect(camera.aspect).toBeCloseTo(W / H, 6);
      controls.dispose();
    });

    it('conserva el zoom del usuario al abrir y cerrar la hoja', () => {
      const { camera, element, controls } = create();
      controls.setViewport(W, H, 0);
      settle(controls);
      for (let i = 0; i < 4; i++) {
        element.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, cancelable: true }));
      }
      settle(controls);
      const zoom = camera.position.length() - fitDistanceForViewport(W, H, FOV, 0);
      expect(zoom).toBeGreaterThan(0.05);
      controls.setBottomInset(SHEET);
      settle(controls, 150);
      expect(camera.position.length() - fitDistanceForViewport(W, H, FOV, SHEET)).toBeCloseTo(zoom, 2);
      controls.setBottomInset(0);
      settle(controls, 150);
      expect(camera.position.length() - fitDistanceForViewport(W, H, FOV, 0)).toBeCloseTo(zoom, 2);
      controls.dispose();
    });
  });
});
