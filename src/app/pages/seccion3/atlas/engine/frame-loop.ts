import gsap from 'gsap';

/**
 * Un solo reloj (TD-02): el motor se suscribe al `gsap.ticker` del shell.
 * No se crea `requestAnimationFrame` ni `setAnimationLoop` propio.
 */
export interface FrameHandle {
  stop(): void;
}

export function addFrameTask(task: () => void): FrameHandle {
  gsap.ticker.add(task);
  let stopped = false;
  return {
    stop(): void {
      if (stopped) return;
      stopped = true;
      gsap.ticker.remove(task);
    },
  };
}
