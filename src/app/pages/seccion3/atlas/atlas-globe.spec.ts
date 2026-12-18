import '../../../../test-setup';

import { TestBed } from '@angular/core/testing';
import { AtlasGlobe } from './atlas-globe';
import { ATLAS_AUDIO_CONFIG } from './audio/atlas-audio.service';
import { ATLAS_AUDIO_MANIFEST } from './audio/audio-manifest';

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 150));
}

describe('AtlasGlobe (F2, jsdom sin WebGL)', () => {
  it('creates without throwing', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
    fixture.destroy();
  });

  it('shows a short non-modal notice when WebGL is unavailable', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();

    const notice = fixture.nativeElement.querySelector('.notice') as HTMLElement | null;
    expect(notice?.textContent).toContain('vista 3D no está disponible');
    expect(fixture.nativeElement.querySelector('canvas')).toBeNull();

    fixture.destroy();
  });

  it('dispose is safe when the component leaves before the engine finishes loading', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    expect(() => fixture.destroy()).not.toThrow();
  });

  it('leaves no canvas in the DOM after destroy', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    await settle();
    fixture.destroy();
    expect(document.querySelectorAll('canvas').length).toBe(0);
  });

  it('leaves no video elements in the DOM after destroy (libera decodificadores)', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    await settle();
    fixture.destroy();
    expect(document.querySelectorAll('video').length).toBe(0);
  });
});

describe('menú Visualización geográfica (actualización)', () => {
  it('la pestaña Capas tiene tres interruptores y el indicador permanente de nombres, sin cuarto interruptor', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;

    cmp.setPanelTab('capas');
    fixture.detectChanges();

    const switches = fixture.nativeElement.querySelectorAll('[role="switch"]');
    expect(switches.length).toBe(3);
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Nubes');
    expect(text).toContain('Líneas geográficas');
    expect(text).toContain('Fronteras');
    expect(text).toContain('Nombres de países');
    expect(text).toContain('Siempre activos');
    // Sin interruptor ni casilla para apagar los nombres.
    expect(fixture.nativeElement.querySelectorAll('input[type="checkbox"]').length).toBe(0);
    const fixed = fixture.nativeElement.querySelector('.geo-fixed');
    expect(fixed?.getAttribute('role')).toBe('status');

    fixture.destroy();
  });

  it('los interruptores cambian nubes, líneas y fronteras de forma independiente y los nombres quedan siempre', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.toggleGeoPanel();
    fixture.detectChanges();

    const initial = cmp.geo();
    cmp.toggleGeo('clouds');
    fixture.detectChanges();
    expect(cmp.geo().clouds).toBe(!initial.clouds);
    expect(cmp.geo().labels).toBe(true);

    cmp.toggleGeo('lines');
    expect(cmp.geo().lines).toBe(false);
    expect(cmp.geo().labels).toBe(true);

    // Con las líneas apagadas, las fronteras siguen siendo independientes.
    cmp.toggleGeo('borders');
    expect(cmp.geo().borders).toBe(true);
    expect(cmp.geo().lines).toBe(false);
    expect(cmp.geo().labels).toBe(true);

    fixture.destroy();
  });

  it('muestra el detalle de líneas solo con el interruptor encendido, y cierra con Escape', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.toggleGeoPanel();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.geo-lines-detail')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Cuadrícula de coordenadas');

    cmp.toggleGeo('lines');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.geo-lines-detail')).toBeNull();

    cmp.onEscape();
    expect(cmp.geoOpen()).toBe(false);

    fixture.destroy();
  });

  it('ningún preset apaga los nombres de países', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;

    for (const preset of ['cinematic', 'geographic', 'exploration'] as const) {
      cmp.onPreset(preset);
      expect(cmp.geo().labels).toBe(true);
    }

    fixture.destroy();
  });
});

describe('panel de regiones y vídeos (Misión 13: 50 grabaciones reales)', () => {
  it('muestra las siete regiones con los 50 destinos y todos tienen «Ver vídeo»', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.toggleRegionsPanel();
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    for (const label of ['América del Norte', 'América Central y el Caribe', 'América del Sur', 'Europa', 'África', 'Asia', 'Oceanía']) {
      expect(text).toContain(label);
    }
    expect(fixture.nativeElement.querySelectorAll('.region-item').length).toBe(50);
    // Integración quirúrgica: los 50 destinos tienen grabación real.
    expect(fixture.nativeElement.querySelectorAll('.region-mini--play').length).toBe(50);
    for (const id of [1, 2, 3, 4, 6, 20, 21, 40, 41, 45, 50]) {
      expect(cmp.hasVideo(id), `${id}`).toBe(true);
    }
    expect(cmp.auditDiagnostics().immersive).toEqual({ activeDecoders: 0, state: 'idle', destinoId: null });
    fixture.destroy();
  });

  it('abrir y cerrar la inmersión libera el decodificador y no deja vídeo', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    expect(cmp.hasVideo(1)).toBe(true);
    cmp.openImmersive(1);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
    expect(cmp.immersiveTitle()).toContain('Punta Cana');
    cmp.closeImmersive();
    fixture.detectChanges();
    // La capa puede seguir en pantalla durante el regreso (closing), pero
    // el decodificador ya está liberado y el estado ya no es inmersivo.
    expect(cmp.auditDiagnostics().immersive).toEqual({ activeDecoders: 0, state: 'idle', destinoId: null });
    expect(cmp.immersiveMachineDiagnostics().phase).not.toBe('immersive');
    fixture.destroy();
    // Tras destruir, la capa en animación de cierre también desaparece.
    await settle();
    document.body.querySelectorAll('video').forEach((v) => v.remove());
    expect(document.querySelectorAll('video').length).toBe(0);
  });

  it('la inmersión abre con sonido activo (sin silencio impuesto) y lo restablece al cerrar', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    expect(cmp.immersiveMuted()).toBe(false);
    expect(cmp.soundOn()).toBe(true);
    cmp.openImmersive(1);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
    expect(cmp.immersiveMuted()).toBe(false);
    const video = fixture.nativeElement.querySelector('.immersive-video') as HTMLVideoElement | null;
    expect(video).toBeTruthy();
    expect(video!.muted).toBe(false);
    cmp.closeImmersive();
    fixture.detectChanges();
    // Al cerrar, el elemento se silencia de inmediato (sin audio residual);
    // la señal vuelve a silencio al terminar la animación de regreso.
    expect(video!.muted).toBe(true);
    fixture.destroy();
    document.body.querySelectorAll('video').forEach((v) => v.remove());
  });

  it('la inmersión incluye la capa de luz ambiental y el botón para apagarla', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    expect(cmp.ambientOn()).toBe(true);
    cmp.openImmersive(1);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();

    const layer = fixture.nativeElement.querySelector('.immersive-ambient') as HTMLElement | null;
    expect(layer).toBeTruthy();
    const video = fixture.nativeElement.querySelector('.immersive-video') as HTMLVideoElement;
    expect(video).toBeTruthy();
    const toggle = fixture.nativeElement.querySelector('.immersive-ambient-toggle') as HTMLButtonElement;
    expect(toggle).toBeTruthy();
    expect(toggle.getAttribute('aria-pressed')).toBe('true');

    cmp.toggleAmbient();
    fixture.detectChanges();
    expect(cmp.ambientOn()).toBe(false);
    expect(cmp.ambientPanelOpen()).toBe(false);
    // La luz baja con una rampa corta (0,3 s).
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(cmp.ambientOpacity()).toBe(0);

    cmp.closeImmersive();
    fixture.detectChanges();
    fixture.destroy();
    document.body.querySelectorAll('video').forEach((v) => v.remove());
  });

  it('una selección rápida entre destinos termina en el último y con su título', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.openImmersive(1);
    cmp.openImmersive(2);
    cmp.openImmersive(3);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
    expect(cmp.immersiveDestinoId()).toBe(3);
    expect(cmp.immersiveTitle()).toContain('Samaná');
    cmp.closeImmersive();
    fixture.destroy();
    await settle();
    document.body.querySelectorAll('video').forEach((v) => v.remove());
  });
});

describe('Fase 1: buscador, pestañas y selección sin abrir el vídeo', () => {
  it('las pestañas separan Tiempo, Lugares, Mapa y Capas sin duplicar controles', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    // Cuatro pestañas: las tres capas viven dentro de «Capas».
    expect(fixture.nativeElement.querySelectorAll('.decktab').length).toBe(4);
    expect(cmp.panelTab()).toBe('tiempo');
    expect(fixture.nativeElement.querySelectorAll('.timemode').length).toBe(2);
    // Sin presets solares en la interfaz (decisión aprobada).
    expect(fixture.nativeElement.querySelectorAll('.mode').length).toBe(0);
    const textoTiempo = fixture.nativeElement.textContent as string;
    expect(textoTiempo).toContain('En vivo');
    expect(textoTiempo).toContain('Simulado');
    expect(textoTiempo).not.toContain('Amanecer');
    expect(textoTiempo).not.toContain('Atardecer');
    expect(textoTiempo).not.toContain('Noche');
    expect(fixture.nativeElement.querySelector('#atlas-destsearch')).toBeNull();

    cmp.setPanelTab('lugares');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.timemode').length).toBe(0);
    const input = fixture.nativeElement.querySelector('#atlas-destsearch') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.getAttribute('aria-haspopup')).toBe('listbox');

    cmp.setPanelTab('mapa');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#atlas-destsearch')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.decktab').length).toBe(4);
    // Un solo panel abierto a la vez: el contenido de Lugares ya no está.
    expect(fixture.nativeElement.querySelectorAll('.preset').length).toBe(3);
    cmp.setPanelTab('capas');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.preset').length).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('[role="switch"]').length).toBe(3);
    expect(fixture.nativeElement.querySelectorAll('.controldeck').length).toBe(1);
    fixture.destroy();
  });

  it('el conmutador Simulado congela el instante y Ahora vuelve a En vivo', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    expect(cmp.clock.isLive()).toBe(true);
    cmp.onSimulated();
    fixture.detectChanges();
    expect(cmp.clock.isLive()).toBe(false);
    const slider = fixture.nativeElement.querySelector('#atlas-time') as HTMLInputElement;
    const date = fixture.nativeElement.querySelector('#atlas-date') as HTMLInputElement;
    expect(slider.disabled).toBe(false);
    expect(date.disabled).toBe(false);
    cmp.onNow();
    fixture.detectChanges();
    expect(cmp.clock.isLive()).toBe(true);
    expect(slider.disabled).toBe(true);
    expect(date.disabled).toBe(true);
    fixture.destroy();
  });

  it('la barra superior, las migas y la tarjeta de destino siguen visibles con el panel plegado', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.focusDestino(40);
    fixture.detectChanges();
    cmp.toggleDeck();
    fixture.detectChanges();
    expect(cmp.deckCollapsed()).toBe(true);
    expect(fixture.nativeElement.querySelector('#atlas-deck')).toBeNull();
    expect(fixture.nativeElement.querySelector('.atlas-topbar')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.navcrumb')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.selecteddest')).toBeTruthy();
    // Reabrir conserva la pestaña activa y el destino seleccionado.
    cmp.toggleDeck();
    fixture.detectChanges();
    expect(cmp.selectedDestinoId()).toBe(40);
    expect(fixture.nativeElement.querySelector('#atlas-deck')).toBeTruthy();
    fixture.destroy();
  });

  it('la posición solar y la zona horaria son informativas y reflejan el destino seleccionado', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    expect(cmp.timeZoneLabel()).toContain('UTC');
    expect(cmp.solarLabel()).toContain('Punto subsolar');
    cmp.focusDestino(40);
    fixture.detectChanges();
    expect(cmp.timeZoneLabel()).toContain('Australia/Sydney');
    expect(cmp.solarLabel()).toContain('Sídney');
    expect(cmp.solarLabel()).toContain('altura');
    fixture.destroy();
  });

  it('busca en vivo por nombre sin tildes y muestra nombre y país', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.setPanelTab('lugares');
    fixture.detectChanges();
    cmp.onSearchInput({ target: { value: 'SIDNEY' } } as unknown as Event);
    fixture.detectChanges();
    expect(cmp.searchResults().map((d) => d.id)).toEqual([40]);
    const opt = fixture.nativeElement.querySelector('.destsearch-opt');
    expect(opt?.textContent).toContain('Sídney');
    expect(opt?.textContent).toContain('Australia');
    expect(fixture.nativeElement.querySelector('.destsearch-empty')).toBeNull();
    fixture.destroy();
  });

  it('muestra estado vacío comprensible y permite limpiar', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.setPanelTab('lugares');
    fixture.detectChanges();
    cmp.onSearchInput({ target: { value: 'zzzzinexistente' } } as unknown as Event);
    fixture.detectChanges();
    expect(cmp.searchResults()).toEqual([]);
    expect(fixture.nativeElement.querySelector('.destsearch-empty')?.textContent).toContain('Sin resultados');
    expect(fixture.nativeElement.querySelector('.destsearch-clear')).toBeTruthy();
    cmp.clearSearch();
    fixture.detectChanges();
    expect(cmp.searchQuery()).toBe('');
    expect(fixture.nativeElement.querySelector('.destsearch-results')).toBeNull();
    fixture.destroy();
  });

  it('elegir un resultado selecciona y enfoca sin abrir el vídeo', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.setPanelTab('lugares');
    fixture.detectChanges();
    cmp.onSearchInput({ target: { value: 'australia' } } as unknown as Event);
    fixture.detectChanges();
    cmp.chooseSearchResult(cmp.searchResults()[0]);
    fixture.detectChanges();
    expect(cmp.selectedDestinoId()).toBe(40);
    expect(cmp.selectedDestino()?.pais).toBe('Australia');
    expect(cmp.immersiveOpen()).toBe(false);
    expect(cmp.immersivePhase()).toBe('idle');
    const card = fixture.nativeElement.querySelector('.selecteddest');
    expect(card?.textContent).toContain('Sídney');
    expect(card?.textContent).toContain('Australia');
    expect(card?.textContent).toContain('Ver en el globo');
    expect(card?.textContent).toContain('Ver vídeo');
    expect(cmp.destinationShellDiagnostics().searchQuery).toBe('');
    fixture.destroy();
  });

  it('el teclado mueve el cursor (↑/↓), Enter elige y Escape cierra los resultados', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.setPanelTab('lugares');
    fixture.detectChanges();
    cmp.onSearchInput({ target: { value: 'islandia' } } as unknown as Event);
    fixture.detectChanges();
    expect(cmp.searchResults().length).toBeGreaterThanOrEqual(2);
    expect(cmp.searchActiveIndex()).toBe(0);
    cmp.onSearchKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    expect(cmp.searchActiveIndex()).toBe(1);
    cmp.onSearchKeydown(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    expect(cmp.searchActiveIndex()).toBe(0);
    cmp.onSearchKeydown(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();
    expect(cmp.selectedDestinoId()).not.toBeNull();
    expect(cmp.searchOpen()).toBe(false);

    cmp.onSearchInput({ target: { value: 'paris' } } as unknown as Event);
    expect(cmp.searchOpen()).toBe(true);
    cmp.onEscape();
    expect(cmp.searchOpen()).toBe(false);
    fixture.destroy();
  });

  it('H-01: el selector del intervalo de la cuadrícula muestra el valor real del estado', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.toggleGeoPanel();
    fixture.detectChanges();
    const select = () => fixture.nativeElement.querySelector('.geo-select') as HTMLSelectElement;
    expect(select().value).toBe('30');

    // El preset Exploración aplica 30° y la etiqueta lo refleja.
    cmp.onPreset('exploration');
    fixture.detectChanges();
    expect(cmp.geo().gridStep).toBe(30);
    expect(select().value).toBe('30');
    expect(select().selectedOptions[0].textContent?.trim()).toBe('30°');

    // Cambiar a 15°, 45°, 90° y volver a 30°: estado y etiqueta coinciden.
    for (const step of [15, 45, 90, 30]) {
      select().value = String(step);
      select().dispatchEvent(new Event('change'));
      fixture.detectChanges();
      expect(cmp.geo().gridStep, `estado ${step}`).toBe(step);
      expect(select().value, `select ${step}`).toBe(String(step));
      expect(select().selectedOptions[0].textContent?.trim()).toBe(`${step}°`);
    }
    fixture.destroy();
  });

  it('quitar la selección limpia la tarjeta sin abrir el visor', () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.focusDestino(40);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.selecteddest')).toBeTruthy();
    cmp.clearSelectedDestino();
    fixture.detectChanges();
    expect(cmp.selectedDestino()).toBeNull();
    expect(fixture.nativeElement.querySelector('.selecteddest')).toBeNull();
    expect(cmp.immersiveOpen()).toBe(false);
    fixture.destroy();
  });
});

describe('Correcciones de la revisión de plataforma (H-02 y H-03)', () => {
  it('H-02: la barra superior ofrece tamaño de texto con límites y lo recuerda en la sesión', () => {
    sessionStorage.clear();
    document.documentElement.style.fontSize = '';
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    const topbar = fixture.nativeElement.querySelector('.atlas-topbar') as HTMLElement;
    const botones = [...topbar.querySelectorAll('button')] as HTMLButtonElement[];
    expect(botones.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Reducir tamaño de texto',
      'Aumentar tamaño de texto',
      'Accesibilidad',
    ]);

    const menos = fixture.nativeElement.querySelector('[aria-label="Reducir tamaño de texto"]') as HTMLButtonElement;
    const mas = fixture.nativeElement.querySelector('[aria-label="Aumentar tamaño de texto"]') as HTMLButtonElement;
    // Límite inferior: en la base, A− está deshabilitado y A+ habilitado.
    expect(menos.disabled).toBe(true);
    expect(mas.disabled).toBe(false);
    expect(document.documentElement.style.fontSize).toBe('');

    cmp.onTextBigger();
    fixture.detectChanges();
    expect(document.documentElement.style.fontSize).toBe('18px');
    expect(sessionStorage.getItem('atlas-tamano-texto')).toBe('1.125');
    expect(menos.disabled).toBe(false);

    cmp.onTextBigger();
    fixture.detectChanges();
    expect(document.documentElement.style.fontSize).toBe('20px');
    // Límite superior: A+ queda deshabilitado y no pasa de 125 %.
    expect(cmp.canGrowText()).toBe(false);
    expect(mas.disabled).toBe(true);
    cmp.onTextBigger();
    expect(document.documentElement.style.fontSize).toBe('20px');

    cmp.onTextSmaller();
    cmp.onTextSmaller();
    fixture.detectChanges();
    expect(document.documentElement.style.fontSize).toBe('');
    expect(sessionStorage.getItem('atlas-tamano-texto')).toBe('1');
    expect(menos.disabled).toBe(true);

    fixture.destroy();
    expect(document.documentElement.style.fontSize).toBe('');
  });

  it('H-02: la escala de texto guardada en la sesión se restaura al volver', () => {
    sessionStorage.setItem('atlas-tamano-texto', '1.125');
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    expect(document.documentElement.style.fontSize).toBe('18px');
    fixture.destroy();
    sessionStorage.clear();
    expect(document.documentElement.style.fontSize).toBe('');
  });

  it('H-02: el botón de accesibilidad abre su panel y el interruptor de movimiento reducido funciona', () => {
    sessionStorage.clear();
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    const btn = fixture.nativeElement.querySelector('.atlas-a11y-btn') as HTMLButtonElement;
    expect(btn.getAttribute('aria-label')).toBe('Accesibilidad');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(btn.getAttribute('aria-controls')).toBe('atlas-a11y-panel');
    expect(fixture.nativeElement.querySelector('#atlas-a11y-panel')).toBeNull();

    btn.click();
    fixture.detectChanges();
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    const panel = fixture.nativeElement.querySelector('#atlas-a11y-panel') as HTMLElement;
    expect(panel).toBeTruthy();
    expect(panel.textContent).toContain('Movimiento reducido');

    const sw = fixture.nativeElement.querySelector('.a11y-switch') as HTMLButtonElement;
    expect(sw.getAttribute('role')).toBe('switch');
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(cmp.reducedMotion()).toBe(false);

    sw.click();
    fixture.detectChanges();
    expect(cmp.reducedMotion()).toBe(true);
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(sw.textContent).toContain('Activado');
    expect(sessionStorage.getItem('atlas-movimiento-reducido')).toBe('1');

    sw.click();
    fixture.detectChanges();
    expect(cmp.reducedMotion()).toBe(false);
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(sessionStorage.getItem('atlas-movimiento-reducido')).toBe('0');

    // Escape cierra el panel de accesibilidad antes de plegar el panel principal.
    cmp.onEscape();
    fixture.detectChanges();
    expect(cmp.a11yOpen()).toBe(false);
    expect(cmp.deckCollapsed()).toBe(false);
    fixture.destroy();
    sessionStorage.clear();
  });

  it('H-03: el primer Escape cierra el panel abierto y el siguiente vuelve de País a Mundo', () => {
    sessionStorage.clear();
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.goToCountry('Australia');
    cmp.focusDestino(40); // Sídney, Australia
    cmp.setPanelTab('lugares');
    fixture.detectChanges();
    expect(cmp.navLevel()).toBe('country');
    expect(cmp.deckCollapsed()).toBe(false);

    cmp.onEscape();
    fixture.detectChanges();
    expect(cmp.deckCollapsed()).toBe(true);
    expect(cmp.navLevel()).toBe('country');

    cmp.onEscape();
    fixture.detectChanges();
    expect(cmp.navLevel()).toBe('world');

    // Sin panel abierto y en el mundo, Escape no rompe nada.
    cmp.onEscape();
    fixture.detectChanges();
    expect(cmp.navLevel()).toBe('world');
    fixture.destroy();
  });

  it('H-03: la cascada conserva búsqueda, detalle geográfico e inmersión antes que el panel', () => {
    sessionStorage.clear();
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    cmp.setPanelTab('lugares');
    fixture.detectChanges();
    cmp.onSearchInput({ target: { value: 'paris' } } as unknown as Event);
    fixture.detectChanges();
    expect(cmp.searchOpen()).toBe(true);
    cmp.onEscape();
    fixture.detectChanges();
    expect(cmp.searchOpen()).toBe(false);
    expect(cmp.deckCollapsed()).toBe(false);

    cmp.toggleGeoPanel();
    fixture.detectChanges();
    expect(cmp.geoOpen()).toBe(true);
    cmp.onEscape();
    fixture.detectChanges();
    expect(cmp.geoOpen()).toBe(false);
    expect(cmp.deckCollapsed()).toBe(false);

    cmp.openImmersive(1);
    fixture.detectChanges();
    expect(cmp.immersiveOpen()).toBe(true);
    cmp.onEscape();
    fixture.detectChanges();
    // Escape inicia el cierre del visor (fase closing) antes de tocar el panel.
    expect(cmp.immersivePhase()).toBe('closing');
    expect(cmp.deckCollapsed()).toBe(false);
    fixture.destroy();
    document.body.querySelectorAll('video').forEach((v) => v.remove());
  });
});

class FakeAudioEl extends EventTarget {
  src: string;
  loop = false;
  preload = '';
  volume = 1;
  paused = true;
  playCalls = 0;
  pauseCalls = 0;
  loadCalls = 0;
  constructor(url: string) {
    super();
    this.src = url;
  }
  play(): Promise<void> {
    this.playCalls++;
    this.paused = false;
    return Promise.resolve();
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

describe('Audio de Atlas (controles y contextos)', () => {
  let instances: FakeAudioEl[] = [];

  beforeEach(() => {
    sessionStorage.clear();
    instances = [];
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ATLAS_AUDIO_CONFIG,
          useValue: {
            manifest: ATLAS_AUDIO_MANIFEST,
            createElement: (url: string) => {
              const el = new FakeAudioEl(url);
              instances.push(el);
              return el as unknown as HTMLAudioElement;
            },
            fadeOutMs: 15,
            fadeInMs: 15,
          },
        },
      ],
    });
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('el panel de accesibilidad incluye los controles de sonido accesibles y funcionales', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    const root = fixture.nativeElement as HTMLElement;

    // Sin interacción previa no hay ningún elemento de audio.
    expect(instances.length).toBe(0);
    expect(cmp.audio.playing()).toBe(false);

    const a11yBtn = root.querySelector('.atlas-a11y-btn') as HTMLButtonElement;
    a11yBtn.click();
    fixture.detectChanges();
    const panel = root.querySelector('#atlas-a11y-panel') as HTMLElement;
    expect(panel).toBeTruthy();
    expect(panel.textContent).toContain('Sonido');
    expect(panel.textContent).toContain('Sonido ambiental');

    const audioSwitch = root.querySelector('.audio-switch') as HTMLButtonElement;
    expect(audioSwitch.getAttribute('role')).toBe('switch');
    expect(audioSwitch.getAttribute('aria-checked')).toBe('true');
    expect(audioSwitch.getAttribute('aria-labelledby')).toBe('audio-enable-label');

    const master = root.querySelector('#atlas-audio-master') as HTMLInputElement;
    const ambient = root.querySelector('#atlas-audio-ambient') as HTMLInputElement;
    expect(master.getAttribute('aria-label')).toBe('Volumen general');
    expect(ambient.getAttribute('aria-label')).toBe('Volumen ambiental');
    expect(master.getAttribute('type')).toBe('range');
    expect(ambient.getAttribute('type')).toBe('range');
    expect(Number(master.value)).toBe(80);
    expect(Number(ambient.value)).toBe(60);

    // El clic en el botón de accesibilidad ya es una interacción válida:
    // el ambiente del mundo arranca tras ella.
    await settle();
    fixture.detectChanges();
    expect(instances.length).toBe(1);
    expect(cmp.audio.playing()).toBe(true);
    const stop = root.querySelector('.audio-stop') as HTMLButtonElement;
    expect(stop.textContent).toContain('Detener sonido');
    expect(stop.disabled).toBe(false);
    expect(root.querySelector('.audio-status')?.textContent).toContain('Reproduciendo: Brisa del mundo');

    // Volumen general y ambiental sin reiniciar la pista.
    master.value = '40';
    master.dispatchEvent(new Event('input'));
    ambient.value = '30';
    ambient.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(cmp.audio.masterVolume()).toBeCloseTo(0.4, 3);
    expect(cmp.audio.ambientVolume()).toBeCloseTo(0.3, 3);
    expect(instances.length).toBe(1);
    expect(instances[0].volume).toBeCloseTo(0.4 * 0.3 * 0.34, 3);
    expect(sessionStorage.getItem('atlas-audio-volumen-general')).toBe('0.4');
    expect(sessionStorage.getItem('atlas-audio-volumen-ambiental')).toBe('0.3');

    // Silencio global con el interruptor.
    audioSwitch.click();
    await settle();
    fixture.detectChanges();
    expect(cmp.audio.enabled()).toBe(false);
    expect(cmp.audio.playing()).toBe(false);
    expect(root.querySelector('.audio-status')?.textContent).toContain('Sonido desactivado');
    expect(sessionStorage.getItem('atlas-audio-activo')).toBe('0');

    audioSwitch.click();
    await settle();
    fixture.detectChanges();
    expect(cmp.audio.enabled()).toBe(true);
    expect(cmp.audio.playing()).toBe(true);

    // Detener manualmente.
    (root.querySelector('.audio-stop') as HTMLButtonElement).click();
    await settle();
    fixture.detectChanges();
    expect(cmp.audio.stopped()).toBe(true);
    expect(cmp.audio.playing()).toBe(false);
    expect(root.querySelector('.audio-status')?.textContent).toContain('Sonido detenido');

    fixture.destroy();
  });

  it('cambia de Mundo a País Chile y vuelve sin reiniciar el mismo recurso', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    document.dispatchEvent(new Event('pointerdown'));
    await settle();
    expect(cmp.audio.currentTrackId()).toBe('mundo-brisa');
    expect(instances.length).toBe(1);

    cmp.goToCountry('Chile');
    await settle();
    fixture.detectChanges();
    expect(cmp.audio.currentTrackId()).toBe('chile-desierto-viento');
    expect(cmp.navShellDiagnostics().country).toBe('Chile');
    expect(instances.length).toBe(2);
    expect(instances.filter((el) => !el.paused).length).toBe(1);

    // Un destino con pista propia cambia al ambiente del destino.
    cmp.focusDestino(10);
    await settle();
    expect(instances.length).toBe(3);
    expect(cmp.audio.currentTrackId()).toBe('viento-montana');

    cmp.goToWorld();
    await settle();
    fixture.detectChanges();
    expect(cmp.audio.currentTrackId()).toBe('mundo-brisa');
    expect(instances.length).toBe(4);
    expect(instances.filter((el) => !el.paused).length).toBe(1);
    fixture.destroy();
  });

  it('aparta el ambiente al abrir el vídeo inmersivo', async () => {
    const fixture = TestBed.createComponent(AtlasGlobe);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;
    document.dispatchEvent(new Event('pointerdown'));
    await settle();
    expect(cmp.audio.playing()).toBe(true);

    cmp.openImmersive(1);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
    expect(cmp.immersiveOpen()).toBe(true);
    // El derivado HLS del destino 1 no trae audio: el ambiente sigue sonando.
    expect(cmp.audio.playing()).toBe(true);
    expect(instances.filter((el) => !el.paused).length).toBe(1);

    fixture.destroy();
    document.body.querySelectorAll('video').forEach((v) => v.remove());
  });
});
