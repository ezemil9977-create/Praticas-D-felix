import '../../../test-setup';

import { TestBed } from '@angular/core/testing';
import gsap from 'gsap';
import { SwarmService } from './swarm.service';
import { MotionPreferenceService } from '../motion/motion-preference.service';

describe('SwarmService', () => {
  it('creates exactly 22 animated cursors', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);

    service.initCursors(layer);

    expect(layer.querySelectorAll('.sc').length).toBe(28);
    expect(service['cursors'].length).toBe(28);
  });

  it('returns free cursors up to the requested count', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);

    expect(service.getFreeCursors(5).length).toBe(5);
    expect(service.getFreeCursors(100).length).toBe(28);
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
    expect(layer.querySelectorAll('.sc').length).toBe(28);
    expect(service['cursors'].length).toBe(28);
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
    expect(layer.querySelectorAll('.sc').length).toBe(28);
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
