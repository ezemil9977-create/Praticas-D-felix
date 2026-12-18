import '../../../../../test-setup';

import { ResourceRegistry } from './resource-registry';

describe('ResourceRegistry', () => {
  it('tracks resources and returns them', () => {
    const registry = new ResourceRegistry();
    const resource = { dispose: () => {} };
    expect(registry.track(resource)).toBe(resource);
    expect(registry.size).toBe(1);
  });

  it('disposes everything in reverse order and empties itself', () => {
    const registry = new ResourceRegistry();
    const order: number[] = [];
    registry.track({ dispose: () => order.push(1) });
    registry.track({ dispose: () => order.push(2) });
    registry.disposeAll();
    expect(order).toEqual([2, 1]);
    expect(registry.size).toBe(0);
  });

  it('keeps releasing when one resource throws', () => {
    const registry = new ResourceRegistry();
    let released = false;
    registry.track({
      dispose: () => {
        throw new Error('broken');
      },
    });
    registry.track({ dispose: () => (released = true) });
    expect(() => registry.disposeAll()).not.toThrow();
    expect(released).toBe(true);
    expect(registry.size).toBe(0);
  });
});
