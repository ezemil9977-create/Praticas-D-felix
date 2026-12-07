import '../../../test-setup';

import { TestBed } from '@angular/core/testing';
import { SwarmService } from './swarm.service';

describe('SwarmService', () => {
  it('creates exactly 22 animated cursors', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);

    service.initCursors(layer);

    expect(layer.querySelectorAll('.sc').length).toBe(22);
    expect(service['cursors'].length).toBe(22);
  });

  it('returns free cursors up to the requested count', () => {
    const service = TestBed.inject(SwarmService);
    const layer = document.createElement('div');
    document.body.appendChild(layer);
    service.initCursors(layer);

    expect(service.getFreeCursors(5).length).toBe(5);
    expect(service.getFreeCursors(100).length).toBe(22);
  });
});
