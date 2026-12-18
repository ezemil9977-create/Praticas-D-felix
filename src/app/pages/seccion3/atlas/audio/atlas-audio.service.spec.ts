import '../../../../../test-setup';

import { TestBed } from '@angular/core/testing';
import {
  ATLAS_AUDIO_CONFIG,
  AtlasAudioService,
  type AtlasAudioConfig,
} from './atlas-audio.service';
import { ATLAS_AUDIO_MANIFEST, type AtlasAudioManifest } from './audio-manifest';

class FakeAudio extends EventTarget {
  src: string;
  loop = false;
  preload = '';
  volume = 1;
  paused = true;
  playCalls = 0;
  pauseCalls = 0;
  loadCalls = 0;
  playImpl: () => Promise<void> = () => Promise.resolve();

  constructor(url: string) {
    super();
    this.src = url;
  }

  play(): Promise<void> {
    this.playCalls++;
    this.paused = false;
    return this.playImpl();
  }

  pause(): void {
    this.pauseCalls++;
    this.paused = true;
  }

  removeAttribute(name: string): void {
    if (name === 'src') this.src = '';
  }

  load(): void {
    this.loadCalls++;
  }
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

function setup(options?: {
  manifest?: AtlasAudioManifest;
  play?: (el: FakeAudio) => Promise<void>;
  fadeOutMs?: number;
  fadeInMs?: number;
}): { service: AtlasAudioService; instances: FakeAudio[] } {
  const instances: FakeAudio[] = [];
  const config: AtlasAudioConfig = {
    manifest: options?.manifest ?? ATLAS_AUDIO_MANIFEST,
    createElement: (url: string) => {
      const el = new FakeAudio(url);
      if (options?.play) el.playImpl = () => options.play!(el);
      instances.push(el);
      return el as unknown as HTMLAudioElement;
    },
    fadeOutMs: options?.fadeOutMs ?? 15,
    fadeInMs: options?.fadeInMs ?? 15,
  };
  TestBed.configureTestingModule({
    providers: [{ provide: ATLAS_AUDIO_CONFIG, useValue: config }],
  });
  const service = TestBed.inject(AtlasAudioService);
  return { service, instances };
}

describe('AtlasAudioService (servicio centralizado de audio)', () => {
  beforeEach(() => {
    document.documentElement.classList.remove('adl-texto-ampliado');
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('no reproduce nada antes de una interacción válida y arranca tras el primer gesto', async () => {
    sessionStorage.clear();
    const { service, instances } = setup();
    expect(service.enabled()).toBe(true);
    expect(service.playing()).toBe(false);
    expect(instances.length).toBe(0);

    service.setContext({ scope: 'world' });
    await wait(40);
    expect(instances.length).toBe(0);
    expect(service.playing()).toBe(false);

    service.notifyUserGesture();
    await wait(60);
    expect(instances.length).toBe(1);
    expect(service.playing()).toBe(true);
    expect(service.currentTrackId()).toBe('mundo-brisa');
    expect(service.currentTitle()).toBe('Brisa del mundo');
    expect(instances[0].src).toContain('media/atlas/audio/mundo-brisa.mp3');
    expect(instances[0].loop).toBe(true);
    expect(instances[0].volume).toBeCloseTo(0.8 * 0.6 * 0.34, 3);

    service.release();
  });

  it('no reinicia ni duplica el mismo recurso por gestos o cambios de estado irrelevantes', async () => {
    sessionStorage.clear();
    const { service, instances } = setup();
    service.notifyUserGesture();
    await wait(60);
    expect(instances.length).toBe(1);
    service.notifyUserGesture();
    service.notifyUserGesture();
    service.setContext({ scope: 'world', country: null, destinoId: null });
    service.setContext({ scope: 'country', country: 'Australia', destinoId: null });
    await wait(60);
    expect(instances.length).toBe(1);
    expect(instances[0].playCalls).toBe(1);
    expect(service.playing()).toBe(true);

    service.release();
  });

  it('cambia de ambiente con fundido, detiene y libera el anterior y nunca deja dos activos', async () => {
    sessionStorage.clear();
    const { service, instances } = setup();
    service.notifyUserGesture();
    await wait(60);
    expect(service.currentTrackId()).toBe('mundo-brisa');

    service.setContext({ scope: 'country', country: 'Chile' });
    expect(service.loading()).toBe(true);
    await wait(80);
    expect(instances.length).toBe(2);
    expect(instances[0].paused).toBe(true);
    expect(instances[0].src).toBe('');
    expect(instances[0].loadCalls).toBe(1);
    expect(instances[1].src).toContain('chile-desierto-viento.mp3');
    expect(instances[1].paused).toBe(false);
    expect(service.playing()).toBe(true);
    expect(service.currentTrackId()).toBe('chile-desierto-viento');
    expect(service.diagnostics().activeInstances).toBe(1);
    expect(instances.filter((el) => !el.paused).length).toBe(1);

    // Cambiar a un país sin ambiente propio vuelve al fondo del mundo.
    service.setContext({ scope: 'country', country: 'Australia' });
    await wait(80);
    expect(instances.length).toBe(3);
    expect(service.currentTrackId()).toBe('mundo-brisa');
    expect(instances.filter((el) => !el.paused).length).toBe(1);

    // Cambios rápidos: cancela el anterior y solo queda el último.
    service.setContext({ scope: 'country', country: 'Chile' });
    service.setContext({ scope: 'country', country: 'Australia' });
    await wait(100);
    expect(service.playing()).toBe(true);
    expect(instances.filter((el) => !el.paused).length).toBe(1);
    expect(service.currentTrackId()).toBe('mundo-brisa');

    service.release();
  });

  it('soporta destinos con pista propia y hereda el país si no existe pista del destino', async () => {
    sessionStorage.clear();
    const manifest: AtlasAudioManifest = {
      tracks: [
        ...ATLAS_AUDIO_MANIFEST.tracks.slice(0, 2),
        {
          ...ATLAS_AUDIO_MANIFEST.tracks[1],
          id: 'destino-10-prueba',
          title: 'Destino de prueba',
          scope: 'destination',
          destinoId: 10,
          country: undefined,
          path: 'media/atlas/audio/prueba-destino.mp3',
        },
      ],
    };
    const { service, instances } = setup({ manifest });
    service.notifyUserGesture();
    await wait(60);
    expect(service.currentTrackId()).toBe('mundo-brisa');

    service.setContext({ scope: 'destination', country: 'Chile', destinoId: 10 });
    await wait(80);
    expect(service.currentTrackId()).toBe('destino-10-prueba');
    expect(instances[instances.length - 1].src).toContain('prueba-destino.mp3');

    // Destino 12 (Torres del Paine) no tiene pista propia: hereda Chile.
    service.setContext({ scope: 'destination', country: 'Chile', destinoId: 12 });
    await wait(80);
    expect(service.currentTrackId()).toBe('chile-desierto-viento');
    expect(instances.filter((el) => !el.paused).length).toBe(1);

    service.release();
  });

  it('el silencio global y la parada manual detienen con fundido y permiten reactivar', async () => {
    sessionStorage.clear();
    const { service, instances } = setup();
    service.notifyUserGesture();
    await wait(60);
    expect(service.playing()).toBe(true);

    service.setEnabled(false);
    await wait(60);
    expect(service.enabled()).toBe(false);
    expect(service.playing()).toBe(false);
    expect(instances[0].paused).toBe(true);
    expect(sessionStorage.getItem('atlas-audio-activo')).toBe('0');

    service.setEnabled(true);
    await wait(60);
    expect(service.enabled()).toBe(true);
    expect(service.playing()).toBe(true);
    expect(sessionStorage.getItem('atlas-audio-activo')).toBe('1');
    expect(instances.length).toBe(2);

    service.stop();
    await wait(60);
    expect(service.stopped()).toBe(true);
    expect(service.playing()).toBe(false);
    expect(instances[instances.length - 1].paused).toBe(true);

    // Un gesto posterior no reinicia lo detenido manualmente en el mismo contexto.
    service.notifyUserGesture();
    await wait(40);
    expect(service.playing()).toBe(false);

    // Apagar y encender el sonido sí lo reanuda.
    service.setEnabled(false);
    service.setEnabled(true);
    await wait(60);
    expect(service.playing()).toBe(true);
    expect(service.stopped()).toBe(false);

    service.release();
  });

  it('aplica los volúmenes general y ambiental sin reiniciar y los guarda en la sesión', async () => {
    sessionStorage.clear();
    const { service, instances } = setup();
    service.setMasterVolume(0.5);
    service.setAmbientVolume(0.5);
    expect(sessionStorage.getItem('atlas-audio-volumen-general')).toBe('0.5');
    expect(sessionStorage.getItem('atlas-audio-volumen-ambiental')).toBe('0.5');

    service.notifyUserGesture();
    await wait(60);
    expect(instances.length).toBe(1);
    expect(instances[0].playCalls).toBe(1);
    expect(instances[0].volume).toBeCloseTo(0.5 * 0.5 * 0.34, 3);

    service.setMasterVolume(0.4);
    service.setAmbientVolume(0.3);
    expect(instances.length).toBe(1);
    expect(instances[0].volume).toBeCloseTo(0.4 * 0.3 * 0.34, 3);
    expect(service.masterPercent()).toBe(40);
    expect(service.ambientPercent()).toBe(30);

    // Los valores fuera de rango se acotan.
    service.setMasterVolume(5);
    service.setAmbientVolume(-2);
    expect(service.masterVolume()).toBe(1);
    expect(service.ambientVolume()).toBe(0);

    service.release();
  });

  it('restaura las preferencias de sesión al iniciar', () => {
    sessionStorage.setItem('atlas-audio-activo', '0');
    sessionStorage.setItem('atlas-audio-volumen-general', '0.35');
    sessionStorage.setItem('atlas-audio-volumen-ambiental', '0.25');
    const { service } = setup();
    expect(service.enabled()).toBe(false);
    expect(service.masterVolume()).toBeCloseTo(0.35, 3);
    expect(service.ambientVolume()).toBeCloseTo(0.25, 3);
    service.notifyUserGesture();
    expect(service.playing()).toBe(false);
    service.release();
  });

  it('respeta el bloqueo de autoplay y se desbloquea con el siguiente gesto', async () => {
    sessionStorage.clear();
    let blocked = true;
    const { service, instances } = setup({
      play: () => {
        if (blocked) {
          const err = new Error('play blocked');
          err.name = 'NotAllowedError';
          return Promise.reject(err);
        }
        return Promise.resolve();
      },
    });
    service.notifyUserGesture();
    await wait(40);
    expect(service.blocked()).toBe(true);
    expect(service.playing()).toBe(false);
    expect(instances[0].paused).toBe(true);
    expect(service.error()).toBeNull();

    blocked = false;
    service.notifyUserGesture();
    await wait(60);
    expect(service.blocked()).toBe(false);
    expect(service.playing()).toBe(true);
    expect(service.currentTrackId()).toBe('mundo-brisa');

    service.release();
  });

  it('informa de fallo de reproducción sin romper el estado', async () => {
    sessionStorage.clear();
    const { service, instances } = setup({
      play: () => Promise.reject(new Error('decode error')),
    });
    service.notifyUserGesture();
    await wait(40);
    expect(service.unavailable()).toBe(true);
    expect(service.error()).toBe('No se pudo reproducir el sonido.');
    expect(service.playing()).toBe(false);
    expect(service.currentTrackId()).toBeNull();
    expect(instances[0].paused).toBe(true);
    service.release();
  });

  it('informa de error de carga del recurso sin romper el estado', async () => {
    sessionStorage.clear();
    const { service, instances } = setup({ play: () => Promise.resolve() });
    service.notifyUserGesture();
    await wait(50);
    expect(service.playing()).toBe(true);
    instances[0].dispatchEvent(new Event('error'));
    expect(service.unavailable()).toBe(true);
    expect(service.error()).toBe('No se pudo cargar el sonido.');
    expect(service.playing()).toBe(false);
    expect(service.currentTrackId()).toBeNull();
    service.release();
  });

  it('se aparta durante el vídeo inmersivo y restaura el contexto al cerrar', async () => {
    sessionStorage.clear();
    const { service, instances } = setup();
    service.setContext({ scope: 'country', country: 'Chile' });
    service.notifyUserGesture();
    await wait(60);
    expect(service.currentTrackId()).toBe('chile-desierto-viento');
    expect(service.playing()).toBe(true);

    service.setImmersiveActive(true);
    await wait(60);
    expect(service.playing()).toBe(false);
    expect(instances[0].paused).toBe(true);
    expect(instances.filter((el) => !el.paused).length).toBe(0);

    service.setImmersiveActive(false);
    await wait(60);
    expect(service.playing()).toBe(true);
    expect(service.currentTrackId()).toBe('chile-desierto-viento');
    expect(instances.length).toBe(2);
    expect(instances.filter((el) => !el.paused).length).toBe(1);

    // Si el usuario apaga el sonido durante la inmersión, no suena al cerrar.
    service.setImmersiveActive(true);
    await wait(60);
    service.setEnabled(false);
    service.setImmersiveActive(false);
    await wait(60);
    expect(service.playing()).toBe(false);

    service.release();
  });

  it('se detiene al ocultar la pestaña y reanuda solo al volver si era válido', async () => {
    sessionStorage.clear();
    const { service, instances } = setup();
    service.notifyUserGesture();
    await wait(60);
    expect(service.playing()).toBe(true);

    service.setTabVisible(false);
    expect(service.playing()).toBe(false);
    expect(instances[0].paused).toBe(true);
    expect(instances.filter((el) => !el.paused).length).toBe(0);

    service.setTabVisible(true);
    await wait(60);
    expect(service.playing()).toBe(true);
    expect(instances.filter((el) => !el.paused).length).toBe(1);

    // Si estaba detenido manualmente, volver a la pestaña no lo reinicia.
    service.stop();
    await wait(50);
    service.setTabVisible(false);
    service.setTabVisible(true);
    await wait(50);
    expect(service.playing()).toBe(false);

    service.release();
  });

  it('libera todos los elementos al salir de la sección', async () => {
    sessionStorage.clear();
    const { service, instances } = setup();
    service.notifyUserGesture();
    await wait(60);
    expect(instances.length).toBe(1);
    service.release();
    expect(service.playing()).toBe(false);
    expect(service.loading()).toBe(false);
    expect(service.currentTrackId()).toBeNull();
    expect(service.diagnostics().activeInstances).toBe(0);
    expect(service.diagnostics().totalElements).toBe(0);
    expect(instances.every((el) => el.paused && el.src === '')).toBe(true);

    // Tras liberar, hace falta una nueva interacción válida.
    service.setContext({ scope: 'country', country: 'Chile' });
    service.notifyUserGesture();
    await wait(60);
    expect(instances.length).toBe(2);
    expect(service.playing()).toBe(true);
    service.release();
  });
});
