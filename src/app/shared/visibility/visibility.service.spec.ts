import '../../../test-setup';

import { TestBed } from '@angular/core/testing';
import { VisibilityService } from './visibility.service';

function setVisibility(state: 'visible' | 'hidden'): void {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('VisibilityService', () => {
  afterEach(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
  });

  it('starts visible when the document is visible', () => {
    TestBed.resetTestingModule();
    const service = TestBed.inject(VisibilityService);
    expect(service.hidden()).toBe(false);
  });

  it('sets hidden on visibilitychange and emits on visible$', () => {
    TestBed.resetTestingModule();
    const service = TestBed.inject(VisibilityService);
    const seen: boolean[] = [];
    const sub = service.visible$.subscribe((v) => seen.push(v));

    setVisibility('hidden');
    expect(service.hidden()).toBe(true);
    expect(seen).toEqual([true, false]);

    setVisibility('visible');
    expect(service.hidden()).toBe(false);
    expect(seen).toEqual([true, false, true]);

    sub.unsubscribe();
  });

  it('registers exactly one visibilitychange listener', () => {
    TestBed.resetTestingModule();
    const addSpy = vi.spyOn(document, 'addEventListener');
    const service = TestBed.inject(VisibilityService);
    TestBed.inject(VisibilityService); // root singleton: no second instance

    const visibilityAdds = addSpy.mock.calls.filter((c) => c[0] === 'visibilitychange');
    expect(visibilityAdds.length).toBe(1);

    service.ngOnDestroy();
    addSpy.mockRestore();
  });

  it('removes its listener on destroy', () => {
    TestBed.resetTestingModule();
    const service = TestBed.inject(VisibilityService);
    const removeSpy = vi.spyOn(document, 'removeEventListener');
    service.ngOnDestroy();
    const removed = removeSpy.mock.calls.filter((c) => c[0] === 'visibilitychange');
    expect(removed.length).toBe(1);
    removeSpy.mockRestore();
  });

  it('does not emit when the state does not change', () => {
    TestBed.resetTestingModule();
    const service = TestBed.inject(VisibilityService);
    const seen: boolean[] = [];
    const sub = service.visible$.subscribe((v) => seen.push(v));

    setVisibility('visible');
    expect(seen).toEqual([true]);

    sub.unsubscribe();
  });
});
