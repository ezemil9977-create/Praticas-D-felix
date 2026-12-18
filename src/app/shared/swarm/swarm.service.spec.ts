import '../../../test-setup';

import { TestBed } from '@angular/core/testing';
import gsap from 'gsap';
import { SwarmService } from './swarm.service';
import { MotionPreferenceService } from '../motion/motion-preference.service';

describe('SwarmService', () => {
  it('creates exactly TOTAL animated cursors', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);

    service.initCursors(layer);

    expect(service.TOTAL).toBe(28);
    expect(layer.querySelectorAll('.sc').length).toBe(service.TOTAL);
    expect(service['cursors'].length).toBe(service.TOTAL);
  });

  it('returns free cursors up to the requested count', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);

    expect(service.getFreeCursors(5).length).toBe(5);
    expect(service.getFreeCursors(100).length).toBe(service.TOTAL);
  });
});

describe('SwarmService stabilization (FASE 4.2)', () => {
  it('destroy is safe to call multiple times', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);
    expect(() => {
      service.destroy();
      service.destroy();
    }).not.toThrow();
  });

  it('initCursors is idempotent (no duplicate cursors/timers)', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);
    service.initCursors(layer);
    expect(layer.querySelectorAll('.sc').length).toBe(service.TOTAL);
    expect(service['cursors'].length).toBe(service.TOTAL);
    expect(service['driftTimers'].length).toBeLessThanOrEqual(2);
  });

  it('removes cursors from the DOM on destroy', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);
    service.destroy();
    expect(layer.querySelectorAll('.sc').length).toBe(0);
  });

  it('clears typewrite timers on destroy', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);
    const el = document.createElement('div');
    el.textContent = 'Hi';
    document.body.appendChild(el);
    service.typewriteElement(el, 0);
    service.destroy();
    expect(service['typewriteTimers'].size).toBe(0);
  });

  it('a stale onInterrupt does not release a cursor owned by a newer animation', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);

    const cursor = service['cursors'][0];
    const toSpy = vi.spyOn(gsap, 'to');

    service.sendToWork([cursor], layer, 10);
    const firstInterrupt = toSpy.mock.calls
      .map((c) => c[1])
      .find((opts: any) => typeof opts?.onInterrupt === 'function')?.onInterrupt;

    service.sendToWork([cursor], layer, 10);

    cursor.busy = true;
    if (firstInterrupt) firstInterrupt();
    expect(cursor.busy).toBe(true);

    toSpy.mockRestore();
  });

  it('onComplete releases the cursor for the matching animation', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);

    const cursor = service['cursors'][0];
    const toSpy = vi.spyOn(gsap, 'to');

    service.disperseCursors([cursor], 0);
    const onComplete = toSpy.mock.calls
      .map((c) => c[1])
      .find((opts: any) => typeof opts?.onComplete === 'function')?.onComplete;

    expect(cursor.busy).toBe(true);
    if (onComplete) onComplete();
    expect(cursor.busy).toBe(false);

    toSpy.mockRestore();
  });

  it('a stale onComplete does not release a cursor owned by a newer animation', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);

    const cursor = service['cursors'][0];
    const toSpy = vi.spyOn(gsap, 'to');

    service.disperseCursors([cursor], 0);
    const firstOnComplete = toSpy.mock.calls
      .map((c) => c[1])
      .find((opts: any) => typeof opts?.onComplete === 'function')?.onComplete;

    service.disperseCursors([cursor], 0);

    if (firstOnComplete) firstOnComplete();
    expect(cursor.busy).toBe(true);

    toSpy.mockRestore();
  });
});

describe('SwarmService reduced motion (FASE 5.1)', () => {
  it('does not start ambient timers when reduced motion is preferred', () => {
    const original = window.matchMedia;
    (window as any).matchMedia = (query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    });
    TestBed.resetTestingModule();
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);
    expect(layer.querySelectorAll('.sc').length).toBe(service.TOTAL);
    expect(service['driftTimers'].length).toBe(0);
    service.destroy();
    (window as any).matchMedia = original;
  });

  it('typewriteElement shows text immediately when reduced', () => {
    const original = window.matchMedia;
    (window as any).matchMedia = (query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    });
    TestBed.resetTestingModule();
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);
    const el = document.createElement('div');
    el.textContent = 'Hi';
    document.body.appendChild(el);
    let called = false;
    service.typewriteElement(el, 0, () => { called = true; });
    expect(el.querySelectorAll('.char').length).toBe(2);
    service.destroy();
    (window as any).matchMedia = original;
  });
});

describe('SwarmService build lifecycle (FASE 4)', () => {
  it('registers and clears buildElement timeouts on destroy', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    const target = document.createElement('div');
    document.body.append(layer, target);
    service.initCursors(layer);

    service.buildElement(target, 'card', '#2196f3');
    expect(service['timeouts'].size).toBeGreaterThan(0);

    service.destroy();
    expect(service['timeouts'].size).toBe(0);
  });

  it('does not schedule work after destroy', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    const target = document.createElement('div');
    document.body.append(layer, target);
    service.initCursors(layer);
    service.destroy();

    service.buildElement(target, 'title', '#2196f3');
    expect(service['timeouts'].size).toBe(0);
  });

  it('keeps all cursor trails in the swarm layer so destroy removes them', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);

    expect(layer.querySelectorAll('div').length).toBe(service.TOTAL * 2);
    service.destroy();
    expect(layer.querySelectorAll('div').length).toBe(0);
  });
});

describe('SwarmService pause tokens (DT-04 / FASE 1)', () => {
  function createSwarm() {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);
    return { service, layer };
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('starts unpaused', () => {
    const { service } = createSwarm();
    expect(service.paused).toBe(false);
    service.destroy();
  });

  it('stops ambient motion on pause and rearms it on resume', () => {
    const { service } = createSwarm();
    service['startAmbientDrift']();
    expect(service['ambientTweens'].length).toBeGreaterThan(0);

    service.pause('atlas');
    expect(service.paused).toBe(true);
    expect(service['ambientTweens'].length).toBe(0);
    expect(service['cursors'].length).toBe(service.TOTAL);

    service.resume('atlas');
    expect(service.paused).toBe(false);
    expect(service['ambientTweens'].length).toBeGreaterThan(0);
    service.destroy();
  });

  it('stays paused while another reason is active', () => {
    const { service } = createSwarm();
    service.pause('atlas');
    service.pause('hidden');

    service.resume('atlas');
    expect(service.paused).toBe(true);

    service.resume('hidden');
    expect(service.paused).toBe(false);
    service.destroy();
  });

  it('releases each token only once (no premature resume)', () => {
    const { service } = createSwarm();
    service.pause('atlas');
    service.pause('hidden');

    service.resume('atlas');
    service.resume('atlas');
    service.resume('atlas');
    expect(service.paused).toBe(true);

    service.resume('hidden');
    expect(service.paused).toBe(false);
    service.destroy();
  });

  it('administers each token independently (release order B then A)', () => {
    const { service } = createSwarm();
    service.pause('atlas');
    service.pause('hidden');

    service.resume('hidden');
    expect(service.paused).toBe(true);
    expect(service['pauseTokens'].has('atlas')).toBe(true);
    expect(service['pauseTokens'].has('hidden')).toBe(false);

    service.resume('atlas');
    expect(service.paused).toBe(false);
    expect(service['pauseTokens'].size).toBe(0);
    service.destroy();
  });

  it('an unknown token has no side effects while paused', () => {
    const { service } = createSwarm();
    service.pause('atlas');
    service['startAmbientDrift'](); // sigue en pausa: no debe rearmar nada

    service.resume('unknown');
    expect(service.paused).toBe(true);
    expect(service['pauseTokens'].size).toBe(1);
    expect(service['ambientTweens'].length).toBe(0);

    service.resume('atlas');
    expect(service.paused).toBe(false);
    service.destroy();
  });

  it('ignores unknown tokens and repeated pause of the same token', () => {
    const { service } = createSwarm();
    service.resume('unknown');
    expect(service.paused).toBe(false);

    service.pause('atlas');
    service.pause('atlas');
    service.resume('atlas');
    expect(service.paused).toBe(false);
    service.destroy();
  });

  it('keeps cursors, layer nodes and timers stable across 20 pause/resume cycles', () => {
    const { service, layer } = createSwarm();
    const driftTimers = service['driftTimers'].length;

    for (let i = 0; i < 20; i++) {
      service.pause('atlas');
      service.pause('hidden');
      service.resume('hidden');
      expect(service.paused).toBe(true);
      service.resume('atlas');
      expect(service.paused).toBe(false);
    }

    expect(service['cursors'].length).toBe(service.TOTAL);
    expect(layer.querySelectorAll('.sc').length).toBe(service.TOTAL);
    expect(service['driftTimers'].length).toBe(driftTimers);
    service.destroy();
  });

  it('does not resume after destroy', () => {
    const { service } = createSwarm();
    service.pause('atlas');
    service.destroy();
    service.resume('atlas');
    expect(service['cursors'].length).toBe(0);
    expect(service.paused).toBe(false);
  });
});
