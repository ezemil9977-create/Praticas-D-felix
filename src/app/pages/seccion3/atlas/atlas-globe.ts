import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { VisibilityService } from '../../../shared/visibility/visibility.service';
import { MotionPreferenceService } from '../../../shared/motion/motion-preference.service';
import { AtlasBridgeService } from './bridge/atlas-bridge.service';
import type { AtlasEvent } from './bridge/atlas-events';
import { resolvePerfTier, type PerfTier } from './core/perf-tier';
import { AMBIENT_DEFAULTS } from './engine/ambient-light';
import { paletteBackground, paletteImage, samplePalette } from './engine/ambient-palette';
import {
  GEO_STATE_DEFAULT,
  GRID_STEPS,
  applyGeoPreset,
  normalizeGeoState,
  type GeoLayerState,
  type GeoPreset,
} from './core/geo-state';
import { TimeController } from './modes/time-controller';
import { localSun, localTimeLabel, subsolarPoint } from './core/solar-engine';
import { getDestino, destinosByPais } from './data/catalogo';
import { buscarDestinos } from './data/busqueda';
import { mediaFor } from './data/media-manifest.data';
import {
  GEO_REGIONS,
  allGeoRegionsWithDestinations,
  destinosByGeoRegion,
  type GeoRegionId,
} from './data/regiones';
import { VideoImmersiveHost, type ImmersiveState } from './clips/video-immersive-host';
import { AtlasAudioService } from './audio/atlas-audio.service';
import { ImmersiveMachine, type ImmersivePhase } from './immersive/immersive-machine';
import { PortalOverlay } from './immersive/portal-overlay';
import type { Destino } from './core/destino';
import type { NavLevel } from './core/nav-level';
import gsap from 'gsap';

/**
 * Anfitrión visual del globo dentro de `/seccion3` (F2) y control temporal (F3).
 * No importa `three`: solo habla con el puente, que carga el motor de forma diferida.
 */
@Component({
  selector: 'app-atlas-globe',
  standalone: true,
  providers: [AtlasBridgeService, TimeController],
  template: `
    <div
      #stage
      class="stage"
      [class.stage--ready]="ready()"
      role="img"
      aria-label="Globo terráqueo 3D de Atlas de Luz. Arrastra para girar y usa la rueda o dos dedos para acercar."
    ></div>
    @if (!ready() && !fallback2d() && !notice()) {
      <p class="atlas-loading" role="status">Cargando vista 3D…</p>
    }
    @if (notice()) {
      <p class="notice" role="status">{{ notice() }}</p>
    }

    <!-- Alternativa 2D: sin WebGL (o con el contexto perdido) el atlas sigue
         siendo explorable. Sustituye al globo, no lo duplica, y conserva la
         información esencial: país, destino y su vídeo. -->
    @if (fallback2d()) {
      <section class="fallback2d" aria-label="Atlas en modo de lista (sin 3D)">
        <p class="fallback2d-lead">
          Vista 3D no disponible. Esta lista tiene la misma información: elige un destino para ver su vídeo.
        </p>
        @for (grupo of fallbackGroups; track grupo.region.id) {
          <section class="fallback2d-region">
            <h2 class="fallback2d-title">{{ grupo.region.label }}</h2>
            <ul class="fallback2d-list">
              @for (d of grupo.destinos; track d.id) {
                <li class="fallback2d-item">
                  <button type="button" class="fallback2d-pick" (click)="focusDestino(d.id)">
                    <span class="fallback2d-name">{{ d.nombre }}</span>
                    <span class="fallback2d-pais">{{ d.pais }}</span>
                  </button>
                  @if (hasVideo(d.id)) {
                    <button type="button" class="fallback2d-play" (click)="openImmersive(d.id, true)">Ver vídeo</button>
                  }
                </li>
              }
            </ul>
          </section>
        }
      </section>
    }

    <div class="atlas-ui">
      <!-- Barra superior: identidad, herramientas y estado. Vive dentro de
           Atlas de Luz; no sustituye a la barra global del sitio. -->
      <header class="atlas-topbar">
        <div class="atlas-brand" aria-label="Atlas de Luz. Siempre es hora dorada en algún lugar">
          <svg class="brand-ico" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.5l2.1 6.2 6.4 1.1-4.7 4.4 1.3 6.3-5.1-3.4-5.1 3.4 1.3-6.3L3.5 9.8l6.4-1.1L12 2.5z"/>
          </svg>
          <span class="brand-text">
            <span class="brand-title">Atlas de Luz</span>
            <span class="brand-sub">Siempre es hora dorada en algún lugar</span>
          </span>
        </div>



        <div class="atlas-status">
          <span class="atlas-level" role="status" aria-live="polite">
            @if (navLevel() === 'world') {
              Mundo
            } @else {
              {{ navCountry() }}@if (selectedDestino()) { · {{ selectedDestino()!.nombre }} }
            }
          </span>
          <span class="atlas-live" role="status" [class.atlas-live--sim]="!clock.isLive()" [attr.aria-label]="clock.isLive() ? 'Tiempo en vivo' : 'Tiempo simulado'">
            {{ clock.isLive() ? 'En vivo' : 'Simulado' }}
          </span>
        </div>

        <!-- Tamaño de texto y accesibilidad: controles reales de la barra.
             El tamaño de texto cambia la base tipográfica de Atlas con
             límites y se recuerda en la sesión; accesibilidad abre ajustes
             existentes (movimiento reducido). -->
        <div class="atlas-tools" role="group" aria-label="Accesibilidad y tamaño de texto">
          <div class="atlas-textsize" role="group" aria-label="Tamaño de texto">
            <button
              type="button"
              class="atlas-iconbtn atlas-textsize-btn"
              aria-label="Reducir tamaño de texto"
              title="Reducir tamaño de texto"
              [disabled]="!canShrinkText()"
              (click)="onTextSmaller()"
            >
              <span class="atlas-iconbtn-glyph" aria-hidden="true">A−</span>
            </button>
            <button
              type="button"
              class="atlas-iconbtn atlas-textsize-btn"
              aria-label="Aumentar tamaño de texto"
              title="Aumentar tamaño de texto"
              [disabled]="!canGrowText()"
              (click)="onTextBigger()"
            >
              <span class="atlas-iconbtn-glyph" aria-hidden="true">A+</span>
            </button>
          </div>
          <button
            type="button"
            class="atlas-iconbtn atlas-a11y-btn"
            aria-label="Accesibilidad"
            title="Accesibilidad"
            aria-haspopup="true"
            [attr.aria-expanded]="a11yOpen()"
            [class.atlas-iconbtn--on]="a11yOpen()"
            aria-controls="atlas-a11y-panel"
            (click)="toggleA11yPanel()"
          >
            <svg class="atlas-tool-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.6" r="2.1"/><path d="M4.6 9.1c2.5.7 4.9 1.1 7.4 1.1s4.9-.4 7.4-1.1M12 10.2v4.3M12 14.5l-2.7 5.1M12 14.5l2.7 5.1"/></svg>
          </button>
          <span class="sr-only" aria-live="polite">{{ toolAnnouncement() }}</span>
        </div>
        @if (a11yOpen()) {
          <div id="atlas-a11y-panel" class="atlas-a11y-panel" role="group" aria-label="Ajustes de accesibilidad">
            <h2 class="a11y-panel-title">Accesibilidad</h2>
            <div class="a11y-row">
              <span class="a11y-row-label" id="a11y-reduced-label">Movimiento reducido</span>
              <button
                type="button"
                class="a11y-switch"
                role="switch"
                [attr.aria-checked]="reducedMotion()"
                [class.a11y-switch--on]="reducedMotion()"
                aria-labelledby="a11y-reduced-label"
                (click)="toggleReducedMotion()"
              >{{ reducedMotion() ? 'Activado' : 'Desactivado' }}</button>
            </div>
            <p class="a11y-note">Quita las animaciones de Atlas: entrada, portal, viaje y hoja. También se respeta la preferencia del sistema.</p>
            <div class="audio-section" role="group" aria-label="Sonido">
              <h3 class="a11y-subtitle">Sonido</h3>
              <div class="a11y-row">
                <span class="a11y-row-label" id="audio-enable-label">Sonido ambiental</span>
                <button
                  type="button"
                  class="a11y-switch audio-switch"
                  role="switch"
                  [attr.aria-checked]="audio.enabled()"
                  [class.a11y-switch--on]="audio.enabled()"
                  aria-labelledby="audio-enable-label"
                  (click)="toggleAudio()"
                >{{ audio.enabled() ? 'Activado' : 'Desactivado' }}</button>
              </div>
              <div class="audio-row">
                <label class="audio-row-label" for="atlas-audio-master">Volumen general</label>
                <span class="audio-val">{{ audio.masterPercent() }} %</span>
                <input
                  id="atlas-audio-master"
                  class="audio-slider"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  [value]="audio.masterPercent()"
                  aria-label="Volumen general"
                  (input)="onMasterVolume($event)"
                />
              </div>
              <div class="audio-row">
                <label class="audio-row-label" for="atlas-audio-ambient">Volumen ambiental</label>
                <span class="audio-val">{{ audio.ambientPercent() }} %</span>
                <input
                  id="atlas-audio-ambient"
                  class="audio-slider"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  [value]="audio.ambientPercent()"
                  aria-label="Volumen ambiental"
                  (input)="onAmbientVolume($event)"
                />
              </div>
              <p class="audio-status" role="status">{{ audioStatusLabel() }}</p>
              <button
                type="button"
                class="audio-stop"
                [disabled]="!audio.playing() && !audio.loading()"
                (click)="stopAudio()"
              >Detener sonido</button>
              <p class="a11y-note">Ambiente discreto. Los vídeos inmersivos usan su propio sonido.</p>
            </div>
            <details class="audio-credits">
              <summary>Créditos de audio</summary>
              <p>Mixkit Sound Effects Free License (mixkit.co/license). Freesound: CC0 1.0, CC BY 4.0 (KVV_Audio, javetakami) y CC BY-NC 4.0 (Geoff-Bremner-Audio). Audio de vídeos originales: derechos del propietario. Lista completa en INFORME_INTEGRACION_AUDIO_TOTAL_ATLAS.md.</p>
            </details>
          </div>
        }
      </header>

        <nav class="atlas-rail atlas-toolbar" aria-label="Herramientas del atlas">
          <button
            type="button"
            class="rail-btn decktab"
            [class.rail-btn--on]="isPanelTabActive('tiempo')"
            [attr.aria-expanded]="!deckCollapsed() && panelTab() === 'tiempo'"
            aria-controls="atlas-deck"
            aria-label="Tiempo"
            (click)="onRailTab('tiempo')"
          >
            <svg class="rail-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.2v5.1l3.3 2"/></svg>
            <span class="rail-name">Tiempo</span>
          </button>
          <button
            type="button"
            class="rail-btn decktab"
            [class.rail-btn--on]="isPanelTabActive('lugares')"
            [attr.aria-expanded]="!deckCollapsed() && panelTab() === 'lugares'"
            aria-controls="atlas-deck"
            aria-label="Lugares"
            (click)="onRailTab('lugares')"
          >
            <svg class="rail-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>
            <span class="rail-name">Lugares</span>
          </button>
          <button
            type="button"
            class="rail-btn decktab"
            [class.rail-btn--on]="isPanelTabActive('mapa')"
            [attr.aria-expanded]="!deckCollapsed() && panelTab() === 'mapa'"
            aria-controls="atlas-deck"
            aria-label="Mapa"
            (click)="onRailTab('mapa')"
          >
            <svg class="rail-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.8" ry="8.5"/><path d="M3.5 12h17"/></svg>
            <span class="rail-name">Mapa</span>
          </button>
          <button
            type="button"
            class="rail-btn decktab"
            [class.rail-btn--on]="isPanelTabActive('capas')"
            [attr.aria-expanded]="!deckCollapsed() && panelTab() === 'capas'"
            aria-controls="atlas-deck"
            aria-label="Capas"
            (click)="onRailTab('capas')"
          >
            <svg class="rail-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.2l8 4.1-8 4.1-8-4.1 8-4.1z"/><path d="M4 12.3l8 4.1 8-4.1"/><path d="M4 16.2l8 4.1 8-4.1"/></svg>
            <span class="rail-name">Capas</span>
          </button>
        </nav>

      <!-- Pila contextual: migas + destinos del país + destino seleccionado.
           Permanece visible aunque el panel contextual esté cerrado. -->
      <div class="atlas-headstack">
        <nav class="navcrumb" aria-label="Nivel de navegación">
          <button type="button" class="navcrumb-btn" [class.navcrumb-btn--on]="navLevel() === 'world'" (click)="goToWorld()">Mundo</button>
          @if (navCountry()) {
            <span aria-hidden="true" class="navcrumb-sep">›</span>
            <span class="navcrumb-here" aria-current="page">
              {{ navCountry() }}
              @if (selectedDestino()) { <span class="navcrumb-sep-inner" aria-hidden="true">›</span> {{ selectedDestino()!.nombre }} }
            </span>
          } @else {
            <span class="navcrumb-hint">Doble clic en un país para entrar</span>
          }
        </nav>
        @if (navCountry()) {
          <section class="navdest" aria-label="Destinos del país">
            <div class="navdest-head">
              <h3 class="navdest-title">{{ navCountry() }} · {{ destinosDelPais().length }} {{ destinosDelPais().length === 1 ? 'destino' : 'destinos' }}</h3>
              <button type="button" class="navdest-back" (click)="goToWorld()">← Volver al mundo</button>
            </div>
            @if (destinosDelPais().length > 0) {
              <ul class="navdest-list">
                @for (d of destinosDelPais(); track d.id) {
                  <li class="navdest-item" [class.navdest-item--on]="selectedDestinoId() === d.id">
                    <button type="button" class="navdest-pick" (click)="focusDestino(d.id)" [attr.aria-pressed]="selectedDestinoId() === d.id">
                      <span class="navdest-name">{{ d.nombre }}</span>
                      <span class="navdest-coord">{{ d.lat.toFixed(2) }}°, {{ d.lon.toFixed(2) }}°</span>
                    </button>
                    @if (hasVideo(d.id)) {
                      <button type="button" class="navdest-play" (click)="openImmersive(d.id, true)">Ver vídeo</button>
                    }
                  </li>
                }
              </ul>
            } @else {
              <p class="navdest-empty" role="status">Este país no tiene destinos en el catálogo oficial.</p>
            }
          </section>
        }

        <!-- Destino seleccionado (sin abrir el vídeo). La selección y la
             entrada al visor son acciones separadas. -->
        @if (selectedDestino()) {
          <section class="selecteddest" aria-label="Destino seleccionado">
            <p class="selecteddest-kicker">Destino seleccionado</p>
            <p class="selecteddest-name">{{ selectedDestino()!.nombre }} · {{ selectedDestino()!.pais }}</p>
            <p class="selecteddest-meta">{{ selectedDestino()!.lat.toFixed(2) }}°, {{ selectedDestino()!.lon.toFixed(2) }}° · {{ selectedDestino()!.tz }}</p>
            <div class="selecteddest-actions">
              <button type="button" class="selecteddest-btn" (click)="focusSelectedDestino()">Ver en el globo</button>
              @if (hasVideo(selectedDestino()!.id)) {
                <button type="button" class="selecteddest-btn selecteddest-btn--play" (click)="openImmersive(selectedDestino()!.id, true)">Ver vídeo</button>
              }
              <button type="button" class="selecteddest-btn" (click)="clearSelectedDestino()">Quitar selección</button>
            </div>
          </section>
        }
      </div>

      @if (immersiveOpen() || immersivePhase() !== 'idle') {
        <section
          #immersiveRoot
          class="immersive immersive--open"
          [class.immersive--error]="immersivePhase() === 'error'"
          [class.immersive--intro]="immersivePhase() === 'focusing' || immersivePhase() === 'opening'"
          aria-label="Vídeo inmersivo"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="immersiveTitle()"
        >
          <div class="immersive-frame" [style.borderRadius.px]="immersiveRadius()">
            <!-- Fondo de estrellas: micro paralaje con el vídeo. -->
            <div class="immersive-stars" aria-hidden="true"></div>
            <!-- Niebla/haze volumétrico muy sutil. -->
            <div class="immersive-haze" aria-hidden="true"></div>
            <!-- Capa A/B: luz del propio vídeo. También es el respaldo si el
                 motor no puede dibujar (T3, WebGL caído o arranque). -->
            <div
              class="immersive-ambient"
              aria-hidden="true"
              [style.backgroundImage]="ambientImage() ? 'url(' + ambientImage() + ')' : 'none'"
              [style.opacity]="ambientOpacity()"
            >
              <div class="immersive-ambient-glow" [style.background]="ambientPalette()"></div>
            </div>
            <video
              #immersiveVideo
              class="immersive-video"
              playsinline
              [muted]="immersiveMuted()"
              preload="auto"
              (click)="togglePlay()"
              (timeupdate)="syncPlayback()"
              (play)="syncPlayback()"
              (pause)="syncPlayback()"
              (ended)="syncPlayback()"
              (loadedmetadata)="syncPlayback()"
              [attr.aria-label]="immersiveTitle() ? 'Vídeo de ' + immersiveTitle() : 'Vídeo inmersivo'"
            ></video>
            <div class="immersive-head">
              <h3 class="immersive-title">{{ immersiveTitle() }}</h3>
              <button type="button" class="immersive-close" (click)="closeImmersive()">Volver al globo</button>
            </div>
            <p class="immersive-state" role="status">
              @if (immersivePhase() === 'focusing' || immersivePhase() === 'opening') { Viajando al destino… }
              @else if (immersiveState() === 'loading') { Cargando vídeo… }
              @else if (immersivePhase() === 'error' || immersiveState() === 'error') { El vídeo no se pudo cargar. Puedes reintentar o volver al globo: el globo no se ve afectado. }
              @else if (immersiveState() === 'poster') { Vista previa no disponible en este navegador. }
              @else if (playback().ended) { Vídeo terminado. Pulsa reproducir para verlo de nuevo. }
              @else if (playback().playing) { Reproduciendo… }
              @else { Pausado. }
            </p>
            <div class="immersive-controls">
              <button type="button" class="immersive-btn immersive-play" (click)="togglePlay()" [attr.aria-label]="playback().playing ? 'Pausar' : 'Reproducir'">
                @if (playback().playing) { Pausa } @else { Reproducir }
              </button>
              <input
                type="range"
                class="immersive-progress"
                min="0"
                max="1000"
                step="1"
                [value]="progressValue()"
                (input)="onSeek($event)"
                aria-label="Progreso del vídeo"
              />
              <span class="immersive-time">{{ progressLabel() }}</span>
              <button type="button" class="immersive-btn immersive-sound" (click)="toggleSound()" [attr.aria-label]="immersiveMuted() ? 'Activar sonido' : 'Silenciar'">
                @if (immersiveMuted()) { Activar sonido } @else { Silenciar }
              </button>
              @if (immersivePhase() === 'error' || immersiveState() === 'error') {
                <button type="button" class="immersive-btn immersive-retry" (click)="retryImmersive()">Reintentar</button>
              }
              <button
                type="button"
                class="immersive-btn immersive-ambient-toggle"
                (click)="toggleAmbient()"
                [attr.aria-pressed]="ambientOn()"
                [attr.aria-label]="ambientOn() ? 'Desactivar iluminación ambiental' : 'Activar iluminación ambiental'"
              >
                @if (ambientOn()) { Ambiente } @else { Ambiente apagado }
              </button>
            </div>
            @if (ambientPanelOpen() && ambientOn()) {
              <div class="immersive-ambient-ui" role="group" aria-label="Iluminación ambiental">
                <label class="ambient-row">
                  <span>Intensidad</span>
                  <input type="range" min="0" max="100" step="1" [value]="ambientIntensity()"
                    (input)="onAmbientIntensity($event)" aria-label="Intensidad de la luz ambiental" />
                </label>
                <label class="ambient-row">
                  <span>Desenfoque</span>
                  <input type="range" min="0" max="100" step="1" [value]="ambientBlur()"
                    (input)="onAmbientBlur($event)" aria-label="Desenfoque de la luz ambiental" />
                </label>
                <label class="ambient-row">
                  <span>Saturación</span>
                  <input type="range" min="0" max="150" step="1" [value]="ambientSaturation()"
                    (input)="onAmbientSaturation($event)" aria-label="Saturación de la luz ambiental" />
                </label>
                <label class="ambient-row">
                  <span>Difusión exterior</span>
                  <input type="range" min="0" max="100" step="1" [value]="ambientDiffusion()"
                    (input)="onAmbientDiffusion($event)" aria-label="Difusión exterior de la luz ambiental" />
                </label>
              </div>
            }
          </div>
        </section>
      }

      <!-- Panel contextual único: un solo panel principal abierto a la vez.
           Las migas y la tarjeta de destino siguen visibles fuera de él. -->
      @if (!deckCollapsed()) {
        <section id="atlas-deck" class="controldeck" [attr.aria-label]="'Panel de ' + panelTitle()">
          <div class="deckhead" (pointerdown)="onDeckDragStart($event)">
            <span class="deck-grip" aria-hidden="true"></span>
            <h2 class="deck-title">{{ panelTitle() }}</h2>
            <button type="button" class="deck-close" aria-label="Cerrar panel de controles" title="Cerrar" (click)="toggleDeck()">
              <svg class="deck-close-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>
            </button>
          </div>

          @if (panelTab() === 'tiempo') {
            <section class="timebar" aria-label="Tiempo de Atlas">
              <div class="time-mode" role="group" aria-label="Modo de tiempo">
                <button
                  type="button"
                  class="timemode"
                  [class.timemode--on]="clock.isLive()"
                  [attr.aria-pressed]="clock.isLive()"
                  (click)="onNow()"
                >En vivo</button>
                <button
                  type="button"
                  class="timemode"
                  [class.timemode--on]="!clock.isLive()"
                  [attr.aria-pressed]="!clock.isLive()"
                  (click)="onSimulated()"
                >Simulado</button>
              </div>

              <div class="time-now">
                <output class="clock" for="atlas-time">{{ clockLabel() }}</output>
                <span class="clock-zone">UTC</span>
                <span class="state">{{ clock.isLive() ? 'En vivo' : 'Simulado' }}</span>
              </div>
              <p class="time-date">{{ dateLabel() }}</p>

              <div class="clockrow">
                <label class="time-field" for="atlas-time">
                  <span class="time-field-label">Hora UTC</span>
                  <input
                    #slider
                    id="atlas-time"
                    class="slider"
                    type="range"
                    min="0"
                    max="1439"
                    step="1"
                    [value]="clock.sliderMinutes()"
                    (input)="onSlider($event)"
                    [disabled]="clock.isLive()"
                    [attr.aria-valuetext]="sliderText()"
                    aria-label="Hora UTC simulada"
                  />
                </label>
                <label class="time-field" for="atlas-date">
                  <span class="time-field-label">Fecha UTC</span>
                  <input
                    id="atlas-date"
                    class="date"
                    type="date"
                    [value]="clock.dateIso()"
                    (change)="onDate($event)"
                    [disabled]="clock.isLive()"
                    aria-label="Fecha UTC simulada"
                  />
                </label>
                <button type="button" class="now" (click)="onNow()">Ahora</button>
              </div>
              @if (clock.isLive()) {
                <p class="time-hint">En vivo sigue la hora real. Elige «Simulado» o pulsa «Ahora» para volver.</p>
              }

              <div class="time-info">
                <p class="info-row">
                  <span class="info-k">Zona horaria</span>
                  <span class="info-v">{{ timeZoneLabel() }}</span>
                </p>
                <div class="solar-box">
                  <p class="info-row">
                    <span class="info-k">Posición solar (informativa)</span>
                  </p>
                  <div class="solar-track" aria-hidden="true">
                    <span class="solar-arc"></span>
                    <span class="solar-dot" [style.left.%]="solarArc()"></span>
                  </div>
                  <p class="solar-text">{{ solarLabel() }}</p>
                </div>
              </div>

              <p class="sr-only" aria-live="polite">{{ announcement() }}</p>
            </section>
          }

          @if (panelTab() === 'lugares') {
            <section class="destsearch" aria-label="Buscar destinos">
              <label class="destsearch-label" for="atlas-destsearch">Buscar destino o país</label>
              <div class="destsearch-row">
                <input
                  #searchInput
                  id="atlas-destsearch"
                  class="destsearch-input"
                  type="search"
                  autocomplete="off"
                  placeholder="Escribe un destino o país, p. ej. Sídney o Australia"
                  [value]="searchQuery()"
                  [attr.aria-expanded]="searchOpen()"
                  aria-controls="atlas-search-results"
                  aria-haspopup="listbox"
                  [attr.aria-activedescendant]="searchActiveIndex() >= 0 ? 'atlas-search-opt-' + searchActiveIndex() : null"
                  (input)="onSearchInput($event)"
                  (keydown)="onSearchKeydown($event)"
                  (focus)="onSearchFocus()"
                />
                @if (searchQuery()) {
                  <button type="button" class="destsearch-clear" aria-label="Limpiar búsqueda" (click)="clearSearch()">Limpiar ×</button>
                }
              </div>
              @if (searchOpen() && searchQuery()) {
                @if (searchResults().length > 0) {
                  <ul id="atlas-search-results" class="destsearch-results" role="listbox" aria-label="Resultados de búsqueda">
                    @for (d of searchResults(); track d.id; let i = $index) {
                      <li role="option" [id]="'atlas-search-opt-' + i" [attr.aria-selected]="i === searchActiveIndex()">
                        <button
                          type="button"
                          class="destsearch-opt"
                          [class.destsearch-opt--active]="i === searchActiveIndex()"
                          (click)="chooseSearchResult(d)"
                          (mouseenter)="searchActiveIndex.set(i)"
                        >
                          <span class="destsearch-name">{{ d.nombre }}</span>
                          <span class="destsearch-pais">{{ d.pais }}</span>
                        </button>
                      </li>
                    }
                  </ul>
                } @else {
                  <p class="destsearch-empty" role="status">Sin resultados para «{{ searchQuery() }}». Prueba con otro nombre o país.</p>
                }
              }
            </section>

            <!-- Exploración por regiones geográficas reales: solo enfoca y
                 ofrece las acciones existentes; no inventa datos. -->
            <section class="regionspanel" aria-label="Regiones geográficas">
              <button
                type="button"
                class="regions-toggle"
                [attr.aria-expanded]="regionsOpen()"
                aria-controls="regions-body"
                (click)="toggleRegionsPanel()"
              >
                Regiones <span aria-hidden="true">{{ regionsOpen() ? '–' : '+' }}</span>
              </button>
              @if (regionsOpen()) {
                <div id="regions-body" class="regions-body" role="group" aria-label="Destinos por región">
                  @for (region of geoRegions; track region.id) {
                    <div class="region-block">
                      <h3 class="region-title">{{ region.label }}</h3>
                      <ul class="region-list">
                        @for (d of destinosOf(region.id); track d.id) {
                          <li class="region-item">
                            <span class="region-name">{{ d.nombre }} · {{ d.pais }}</span>
                            @if (hasVideo(d.id)) {
                              <span class="region-actions">
                                <button type="button" class="region-mini" (click)="focusDestino(d.id)">Ver en el globo</button>
                                <button type="button" class="region-mini region-mini--play" (click)="openImmersive(d.id, true)">Ver vídeo</button>
                              </span>
                            } @else {
                              <span class="region-novideo">Sin vídeo integrado</span>
                            }
                          </li>
                        }
                      </ul>
                    </div>
                  }
                </div>
              }
            </section>
          }

          @if (panelTab() === 'mapa') {
            <section class="geopanel" aria-label="Mapa: configuraciones de capas">
              <p class="panel-lead">Las configuraciones cambian las capas visibles. No mueven la cámara ni la iluminación.</p>
              <div class="presets" role="group" aria-label="Configuraciones de capas">
                @for (pr of presets; track pr.id) {
                  <button
                    type="button"
                    class="preset"
                    [class.preset--on]="activePreset() === pr.id"
                    [attr.aria-pressed]="activePreset() === pr.id"
                    (click)="onPreset(pr.id)"
                  >
                    <span class="preset-name">{{ pr.label }}</span>
                    <span class="preset-desc">{{ pr.desc }}</span>
                  </button>
                }
              </div>

              <div class="geopanel-head">
                <button
                  #geoMenuBtn
                  type="button"
                  class="geo-toggle"
                  [attr.aria-expanded]="geoOpen()"
                  aria-controls="geo-body"
                  aria-haspopup="true"
                  (click)="toggleGeoPanel()"
                >
                  Detalle geográfico <span aria-hidden="true">{{ geoOpen() ? '–' : '+' }}</span>
                </button>
              </div>

              @if (geoOpen()) {
                <div id="geo-body" class="geo-body" role="group" aria-label="Detalle geográfico">
                  @if (geo().lines) {
                    <div class="geo-lines-detail" aria-label="Detalle de líneas geográficas">
                      <p class="detail-title">Incluye</p>
                      <ul class="detail-list">
                        <li>Ecuador · 0°</li>
                        <li>Trópico de Cáncer · +23.44°</li>
                        <li>Trópico de Capricornio · −23.44°</li>
                        <li>Círculo polar ártico · +66.56°</li>
                        <li>Círculo polar antártico · −66.56°</li>
                        <li>Meridiano de Greenwich · 0°</li>
                        <li>Antimeridiano · 180°</li>
                        <li>
                          Cuadrícula de coordenadas
                          <label class="geo-step">
                            cada
                            <select
                              class="geo-select"
                              (change)="onGeoStep($event)"
                              aria-label="Intervalo de la cuadrícula en grados"
                            >
                              @for (step of gridSteps; track step) {
                                <option [value]="step" [selected]="step === geo().gridStep">{{ step }}°</option>
                              }
                            </select>
                          </label>
                        </li>
                      </ul>
                    </div>
                  }
                  @if (selectedCountry()) {
                    <p class="geo-selected" role="status">
                      {{ selectedCountry()!.nameEs }}
                      @if (selectedCountry()!.iso) {
                        <span class="geo-iso">{{ selectedCountry()!.iso }}</span>
                      }
                      <button type="button" class="geo-clear" (click)="clearCountry()">Quitar</button>
                    </p>
                  }
                  <p class="geo-note">
                    Fronteras según Natural Earth (criterio cartográfico y de facto; los límites disputados no son una verdad política).
                  </p>
                </div>
              }
            </section>
          }

          @if (panelTab() === 'capas') {
            <section class="geopanel" aria-label="Capas del globo">
              <div class="geo-rows">
                <div class="geo-row geo-row--fixed" aria-label="Nombres de países: siempre activos">
                  <span class="geo-row-label">Nombres de países</span>
                  <span class="geo-fixed" role="status" aria-live="polite">
                    <span class="geo-fixed-dot" aria-hidden="true"></span>
                    Siempre activos
                  </span>
                </div>
                <div class="geo-row">
                  <span class="geo-row-label" id="capa-nubes">Nubes</span>
                  <button
                    type="button"
                    class="geo-switch"
                    role="switch"
                    [attr.aria-checked]="geo().clouds"
                    [class.geo-switch--on]="geo().clouds"
                    aria-labelledby="capa-nubes"
                    (click)="toggleGeo('clouds')"
                  >{{ geo().clouds ? 'Activadas' : 'Desactivadas' }}</button>
                </div>
                <div class="geo-row">
                  <span class="geo-row-label" id="capa-fronteras">Fronteras</span>
                  <button
                    type="button"
                    class="geo-switch"
                    role="switch"
                    [attr.aria-checked]="geo().borders"
                    [class.geo-switch--on]="geo().borders"
                    aria-labelledby="capa-fronteras"
                    (click)="toggleGeo('borders')"
                  >{{ geo().borders ? 'Activadas' : 'Desactivadas' }}</button>
                </div>
                <div class="geo-row">
                  <span class="geo-row-label" id="capa-lineas">Líneas geográficas</span>
                  <button
                    type="button"
                    class="geo-switch"
                    role="switch"
                    [attr.aria-checked]="geo().lines"
                    [class.geo-switch--on]="geo().lines"
                    aria-labelledby="capa-lineas"
                    (click)="toggleGeo('lines')"
                  >{{ geo().lines ? 'Activadas' : 'Desactivadas' }}</button>
                </div>
              </div>
              <p class="geo-hint">Nubes, fronteras y líneas son capas independientes.</p>
            </section>
          }
        </section>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        position: relative;
        flex: 1 1 auto;
        min-height: 0;
        margin-top: 0;
        background: #030817;
        border: 1px solid rgba(255, 255, 255, 0.06);
        overflow: hidden;
        opacity: 0.65;
        transition: opacity 0.6s ease;
      }
      :host(:has(.stage--ready)) {
        opacity: 1;
        overflow: visible;
        border: 0;
        background: none;
      }
      /* Alternativa 2D legible: sin canvas no hay que atenuar el contenido. */
      :host(:has(.fallback2d)) {
        opacity: 1;
        overflow: hidden;
        border: 0;
        background: #030817;
      }
      /* Las etiquetas viven dentro del escenario: con la lista 2D delante no
         deben quedar flotando sobre ella. */
      :host(:has(.fallback2d)) .stage { visibility: hidden; }
      .stage {
        position: absolute;
        inset: 0;
      }
      /* Viñeta cinematográfica y borde fino sobre el canvas. */
      .stage::after {
        content: '';
        position: absolute;
        inset: 0;
        pointer-events: none;
        background:
          radial-gradient(ellipse 78% 72% at 50% 48%, transparent 58%, rgba(3, 8, 23, 0.42) 100%);
        box-shadow: inset 0 0 90px rgba(3, 8, 23, 0.55);
      }
      :host(:has(.stage--ready)) .stage {
        position: absolute;
        inset: 0;
        background: #030817;
        border: 0;
      }
      .stage--ready {
        opacity: 1;
      }
      .atlas-loading {
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        z-index: 5;
        margin: 0;
        padding: 0.55rem 0.9rem;
        font-size: 0.84rem;
        color: rgba(255, 248, 238, 0.9);
        background: rgba(10, 16, 30, 0.78);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 9999px;
        backdrop-filter: blur(10px);
      }
      .notice {
        position: absolute;
        left: 1rem;
        right: 1rem;
        bottom: 1rem;
        z-index: 7;
        margin: 0;
        padding: 0.6rem 0.85rem;
        font-size: 0.82rem;
        line-height: 1.4;
        color: rgba(255, 255, 255, 0.85);
        background: rgba(10, 14, 24, 0.9);
        border-left: 2px solid #d4a857;
      }
      .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
        border: 0;
      }
      @media (prefers-reduced-motion: reduce) {
        :host { transition: none; }
      }
    `,
  ],

})
export class AtlasGlobe implements AfterViewInit, OnDestroy {
  @ViewChild('stage', { static: true }) stage!: ElementRef<HTMLDivElement>;
  @ViewChild('geoMenuBtn', { static: false }) geoMenuBtn?: ElementRef<HTMLButtonElement>;
  @ViewChild('searchInput', { static: false }) searchInputRef?: ElementRef<HTMLInputElement>;
  @ViewChild('immersiveVideo', { static: false }) immersiveVideoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('immersiveRoot', { static: false }) immersiveRootRef?: ElementRef<HTMLElement>;

  private bridge = inject(AtlasBridgeService);
  private visibility = inject(VisibilityService);
  private motion = inject(MotionPreferenceService);
  /** Servicio centralizado de audio (un solo ambiente activo, fundidos y errores). */
  readonly audio = inject(AtlasAudioService);
  readonly audioStatusLabel = computed(() => {
    if (this.audio.loading()) return 'Cargando sonido…';
    if (this.audio.playing()) return `Reproduciendo: ${this.audio.currentTitle()}`;
    if (this.audio.blocked()) return 'El navegador bloqueó el sonido. Pulsa en la página para activarlo.';
    const err = this.audio.error();
    if (err) return err;
    if (!this.audio.enabled()) return 'Sonido desactivado.';
    if (this.audio.stopped()) return 'Sonido detenido.';
    return 'Sin reproducción. Pulsa en la página para activar el sonido.';
  });
  private audioGestureHandler: (() => void) | null = null;
  /** Movimiento reducido vigente (preferencia del sistema o del panel de accesibilidad). */
  readonly reducedMotion = this.motion.reduced;
  readonly clock = inject(TimeController);
  private subscriptions: Subscription[] = [];
  private offEvent?: () => void;
  private offTime?: () => void;

  readonly ready = signal(false);
  readonly notice = signal('');
  /** Alternativa 2D activa: sin WebGL o tras perder el contexto. */
  readonly fallback2d = signal(false);
  readonly fallbackGroups = allGeoRegionsWithDestinations();
  readonly announcement = signal('');
  /** Aviso para lectores de pantalla de los controles de la barra. */
  readonly toolAnnouncement = signal('');
  /** Panel de ajustes de accesibilidad de la barra superior. */
  readonly a11yOpen = signal(false);
  /** Escalas de texto disponibles (base 16 px): 100 %, 112.5 % y 125 %. */
  readonly TEXT_SCALES: readonly number[] = [1, 1.125, 1.25];
  readonly textScaleIndex = signal(0);
  readonly canShrinkText = computed(() => this.textScaleIndex() > 0);
  readonly canGrowText = computed(() => this.textScaleIndex() < this.TEXT_SCALES.length - 1);
  private static readonly SCALE_KEY = 'atlas-tamano-texto';
  private static readonly MOTION_KEY = 'atlas-movimiento-reducido';

  /** Estado geográfico de la sesión (10.2 §2, §6). Persiste en la sesión. */
  readonly geo = signal<GeoLayerState>({ ...GEO_STATE_DEFAULT });
  readonly geoOpen = signal(false);
  readonly activePreset = signal<GeoPreset | null>(null);
  readonly selectedCountry = signal<{ nameEs: string; iso: string | null } | null>(null);
  // --- Fase 2: nivel jerárquico MUNDO → PAÍS (espejo del motor, vía puente) ---
  readonly navLevel = signal<NavLevel>('world');
  readonly navCountry = signal<string | null>(null);
  readonly destinosDelPais = computed<readonly Destino[]>(() => {
    const pais = this.navCountry();
    return pais ? destinosByPais(pais) : [];
  });
  readonly regionsOpen = signal(false);
  // --- Fase 1: pestañas de controles, búsqueda y destino seleccionado ---
  readonly panelTab = signal<'tiempo' | 'lugares' | 'mapa' | 'capas'>('tiempo');
  /**
   * En teléfonos el panel arranca plegado: el globo debe verse primero. El
   * engranaje lo abre y lo cierra; en escritorio arranca abierto.
   */
  readonly deckCollapsed = signal(
    typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      // Móvil y tablet vertical: el panel es una hoja inferior y arranca
      // colapsado para que el planeta se vea primero.
      (window.matchMedia('(max-width: 640px)').matches ||
        window.matchMedia('(max-width: 1024px) and (orientation: portrait)').matches)
  );
  readonly selectedDestinoId = signal<number | null>(null);
  readonly selectedDestino = computed<Destino | null>(() => {
    const id = this.selectedDestinoId();
    return id === null ? null : getDestino(id) ?? null;
  });
  readonly searchQuery = signal('');
  readonly searchOpen = signal(false);
  readonly searchActiveIndex = signal(-1);
  /** Resultados en vivo desde el catálogo oficial (índice precomputado). */
  readonly searchResults = computed<Destino[]>(() => buscarDestinos(this.searchQuery()));
  readonly geoRegions = GEO_REGIONS;
  readonly immersiveOpen = signal(false);
  readonly immersiveDestinoId = signal<number | null>(null);
  readonly immersiveTitle = signal('');
  readonly immersiveState = signal<ImmersiveState>('idle');
  // Sonido activo por defecto (decisión del dueño, dic. 2026): no se impone
  // silencio inicial. Si el navegador bloquea el autoplay sonoro, el host
  // avisa y se desbloquea con la primera interacción (ver onAudioBlocked).
  readonly immersiveMuted = signal(false);
  readonly soundOn = signal(true);
  // --- Iluminación ambiental (misión dic. 2026) ---
  readonly ambientOn = signal(true);
  readonly ambientIntensity = signal(AMBIENT_DEFAULTS.intensity);
  readonly ambientBlur = signal(AMBIENT_DEFAULTS.blur);
  readonly ambientSaturation = signal(AMBIENT_DEFAULTS.saturation);
  readonly ambientDiffusion = signal(AMBIENT_DEFAULTS.diffusion);
  readonly ambientPanelOpen = signal(false);
  /** 0–1: la luz entra al revelar el vídeo y se recoge al cerrar. */
  readonly ambientOpacity = signal(0);
  readonly ambientPalette = signal('none');
  readonly ambientImage = signal('');
  private paletteToken = 0;
  private tier: PerfTier = 'T1';
  private ambientRamp = { value: 0 };
  private ambientTween: gsap.core.Tween | null = null;
  private ambientAttached = false;
  private parallaxHandler: ((e: PointerEvent) => void) | null = null;
  private audioBlocked = false;
  private audioUnlockHandler: (() => void) | null = null;
  private immersiveHost: VideoImmersiveHost | null = null;
  private immersiveVideoEl: HTMLVideoElement | null = null;
  // --- Misión cinematográfica: máquina de estados y viaje ---
  private machine = new ImmersiveMachine();
  readonly playback = signal<{ playing: boolean; ended: boolean; muted: boolean; currentTime: number; duration: number }>({
    playing: false,
    ended: false,
    muted: false,
    currentTime: 0,
    duration: 0,
  });
  readonly immersivePhase = signal<ImmersivePhase>('idle');
  readonly immersiveRadius = signal(0);
  private openToken = 0;
  private closeToken = 0;
  private travelTween: gsap.core.Tween | null = null;
  private closeTween: gsap.core.Tween | null = null;
  private portal: PortalOverlay | null = null;
  private portalToken = 0;
  private enteredFullscreen = false;
  private previousFocus: HTMLElement | null = null;
  readonly gridSteps = GRID_STEPS;
  readonly presets: readonly { id: GeoPreset; label: string; desc: string }[] = [
    { id: 'cinematic', label: 'Cinemático', desc: 'Nubes del usuario; sin fronteras, líneas, grilla ni polos' },
    { id: 'geographic', label: 'Geográfico', desc: 'Fronteras, líneas principales y polos; sin grilla' },
    { id: 'exploration', label: 'Exploración', desc: 'Fronteras, líneas, polos y grilla cada 30°' },
  ];

  private panelTween: gsap.core.Tween | null = null;
  private introAnimated = false;

  /** Hora UTC del instante simulado, para leer y para `aria-valuetext`. */
  readonly clockLabel = computed(() =>
    new Intl.DateTimeFormat('es-ES', {
      timeZone: 'UTC',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(this.clock.simTime()))
  );

  sliderText(): string {
    return `${this.clockLabel()} UTC`;
  }

  /** Fecha UTC larga del instante simulado, legible. */
  readonly dateLabel = computed(() =>
    new Intl.DateTimeFormat('es-ES', {
      timeZone: 'UTC',
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(this.clock.simTime()))
  );

  /** Zona horaria de referencia: el destino seleccionado o UTC. */
  readonly timeZoneLabel = computed(() => {
    const instant = new Date(this.clock.simTime());
    const d = this.selectedDestino();
    if (!d) return 'UTC (referencia)';
    try {
      return `${d.tz} · ${localTimeLabel(instant, d.tz)}`;
    } catch {
      return d.tz;
    }
  });

  /** Posición solar informativa (altura/azimut del destino o punto subsolar). */
  readonly solarLabel = computed(() => {
    const instant = new Date(this.clock.simTime());
    const d = this.selectedDestino();
    if (d) {
      const sun = localSun(instant, d.lat, d.lon);
      return `${d.nombre}: altura ${Math.round(sun.altitudeDeg)}° · azimut ${Math.round(sun.azimuthDeg)}°`;
    }
    const sub = subsolarPoint(instant);
    return `Punto subsolar: ${sub.lat.toFixed(1)}°, ${sub.lng.toFixed(1)}°`;
  });

  /** Posición (0–100 %) del punto solar en el arco informativo. */
  readonly solarArc = computed(() => {
    const d = this.selectedDestino();
    if (!d) return 50;
    const sun = localSun(new Date(this.clock.simTime()), d.lat, d.lon);
    return Math.round(((sun.altitudeDeg + 90) / 180) * 100);
  });

  ngAfterViewInit(): void {
    this.restoreToolPreferences();
    // Audio: preferencias de sesión, contexto inicial Mundo y primera interacción válida.
    this.audio.restorePreferences();
    this.audio.setContext({ scope: 'world', country: null, destinoId: null });
    this.attachAudioGesture();
    this.offEvent = this.bridge.onEvent((event) => this.handleEvent(event));

    // El reloj va primero: el puente guarda el instante si el motor aún no existe.
    this.offTime = this.clock.subscribe((ms) => this.bridge.setSimTime(ms));
    this.bridge.setSimTime(this.clock.simTime());
    this.bridge.setGeoState(this.geo());
    this.animateIntro();

    void this.bridge.mount(this.stage.nativeElement, {
      tier: (this.tier = resolvePerfTier(window.innerWidth, navigator.hardwareConcurrency || 4)),
      reducedMotion: this.motion.reduced(),
    });

    this.clock.start();

    this.subscriptions.push(
      this.visibility.visible$.subscribe((visible) => {
        this.bridge.setActive(visible);
        // Pestaña oculta: el ambiente se detiene y el vídeo inmersivo se pausa
        // para que no siga sonando audio en segundo plano.
        this.audio.setTabVisible(visible);
        if (!visible && this.immersivePhase() !== 'idle') {
          this.immersiveHost?.pauseIfPlaying();
          this.syncPlayback();
        }
      })
    );
  }

  ngOnDestroy(): void {
    if (this.resizeTimer !== null) {
      window.clearTimeout(this.resizeTimer);
      this.resizeTimer = null;
    }
    this.openToken = 0;
    this.portalToken++;
    this.portal?.destroy();
    this.portal = null;
    this.ambientTween?.kill();
    this.detachAmbient();
    this.detachParallax();
    this.detachAudioUnlock();
    this.panelTween?.kill();
    this.panelTween = null;
    this.travelTween?.kill();
    this.travelTween = null;
    this.closeTween?.kill();
    this.closeTween = null;
    // Sin vista activa, el cierre en curso debe terminar ya: la capa no
    // puede quedar huérfana en el DOM tras destruir el componente.
    if (this.immersivePhase() === 'closing') {
      this.machine.finishClose(this.closeToken);
      this.immersiveOpen.set(false);
      this.immersivePhase.set('idle');
    }
    this.detachAudioGesture();
    this.audio.release();
    this.machine.reset();
    this.closeImmersive();
    this.immersiveHost?.destroy();
    this.immersiveHost = null;
    this.clock.stop();
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.subscriptions = [];
    this.offTime?.();
    this.offTime = undefined;
    this.offEvent?.();
    this.offEvent = undefined;
    this.bridge.dispose();
    // Al salir de Atlas se devuelve el tamaño base del documento a su valor.
    this.resetTextScale();
  }

  // ── Barra superior: tamaño de texto, accesibilidad y sonido ──────────────
  /** Primera interacción válida: desbloquea el audio (política de autoplay). */
  private attachAudioGesture(): void {
    if (this.audioGestureHandler) return;
    this.audioGestureHandler = () => this.audio.notifyUserGesture();
    document.addEventListener('pointerdown', this.audioGestureHandler, { capture: true, passive: true });
    document.addEventListener('keydown', this.audioGestureHandler, { capture: true });
    document.addEventListener('click', this.audioGestureHandler, { capture: true });
  }

  private detachAudioGesture(): void {
    if (!this.audioGestureHandler) return;
    document.removeEventListener('pointerdown', this.audioGestureHandler, { capture: true });
    document.removeEventListener('keydown', this.audioGestureHandler, { capture: true });
    document.removeEventListener('click', this.audioGestureHandler, { capture: true });
    this.audioGestureHandler = null;
  }

  /** Mantiene el contexto de audio alineado con Mundo / País / Destino. */
  private syncAudioContext(): void {
    this.audio.setContext({
      scope: this.navLevel(),
      country: this.navCountry(),
      destinoId: this.selectedDestinoId(),
    });
  }

  toggleAudio(): void {
    this.audio.toggleEnabled();
    this.toolAnnouncement.set(`Sonido ambiental: ${this.audio.enabled() ? 'activado' : 'desactivado'}`);
  }

  onMasterVolume(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.audio.setMasterVolume(value / 100);
  }

  onAmbientVolume(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.audio.setAmbientVolume(value / 100);
  }

  stopAudio(): void {
    this.audio.stop();
    this.toolAnnouncement.set('Sonido detenido');
  }

  /** Restaura en la sesión el tamaño de texto y el movimiento reducido. */
  private restoreToolPreferences(): void {
    try {
      const savedScale = Number(window.sessionStorage.getItem(AtlasGlobe.SCALE_KEY));
      const idx = this.TEXT_SCALES.indexOf(savedScale);
      if (idx >= 0) this.textScaleIndex.set(idx);
    } catch { /* sin sesión: se queda la escala base */ }
    this.applyTextScale();
    try {
      const savedMotion = window.sessionStorage.getItem(AtlasGlobe.MOTION_KEY);
      if (savedMotion === '1') this.motion.reduced.set(true);
      else if (savedMotion === '0') this.motion.reduced.set(false);
    } catch { /* sin sesión: manda la preferencia del sistema */ }
  }

  /** Aplica la escala de texto sobre la base tipográfica del documento. */
  private applyTextScale(): void {
    if (typeof document === 'undefined') return;
    const scale = this.TEXT_SCALES[this.textScaleIndex()];
    document.documentElement.style.fontSize = scale === 1 ? '' : `${16 * scale}px`;
    document.documentElement.classList.toggle('adl-texto-ampliado', scale > 1);
  }

  private resetTextScale(): void {
    if (typeof document === 'undefined') return;
    document.documentElement.style.fontSize = '';
    document.documentElement.classList.remove('adl-texto-ampliado');
  }

  private persistScale(): void {
    try {
      window.sessionStorage.setItem(AtlasGlobe.SCALE_KEY, String(this.TEXT_SCALES[this.textScaleIndex()]));
    } catch { /* sin sesión: solo aplica en esta vista */ }
  }

  onTextSmaller(): void {
    if (!this.canShrinkText()) return;
    this.textScaleIndex.update((i) => i - 1);
    this.applyTextScale();
    this.persistScale();
    this.toolAnnouncement.set(`Tamaño de texto: ${Math.round(this.TEXT_SCALES[this.textScaleIndex()] * 100)} %`);
  }

  onTextBigger(): void {
    if (!this.canGrowText()) return;
    this.textScaleIndex.update((i) => i + 1);
    this.applyTextScale();
    this.persistScale();
    this.toolAnnouncement.set(`Tamaño de texto: ${Math.round(this.TEXT_SCALES[this.textScaleIndex()] * 100)} %`);
  }

  toggleA11yPanel(): void {
    this.a11yOpen.update((v) => !v);
  }

  toggleReducedMotion(): void {
    const next = !this.motion.reduced();
    this.motion.reduced.set(next);
    try {
      window.sessionStorage.setItem(AtlasGlobe.MOTION_KEY, next ? '1' : '0');
    } catch { /* sin sesión: solo aplica en esta vista */ }
    this.toolAnnouncement.set(`Movimiento reducido: ${next ? 'activado' : 'desactivado'}`);
  }

  /** Entrada breve de la barra superior; con movimiento reducido no anima. */
  private animateIntro(): void {
    if (this.introAnimated || this.motion.reduced()) return;
    this.introAnimated = true;
    const bar = this.stage?.nativeElement?.closest('app-atlas-globe')?.querySelector('.atlas-topbar');
    if (!bar) return;
    gsap.fromTo(
      bar,
      { opacity: 0, y: -8 },
      { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out', clearProps: 'opacity,transform' }
    );
  }

  /** Apertura animada del panel contextual (sin retrasar la interacción). */
  private animateDeckOpen(): void {
    if (this.motion.reduced()) return;
    requestAnimationFrame(() => {
      const deck = this.stage?.nativeElement?.closest('app-atlas-globe')?.querySelector('.controldeck');
      if (!deck) return;
      this.panelTween?.kill();
      this.panelTween = gsap.fromTo(
        deck,
        { opacity: 0, y: 6 },
        { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out', clearProps: 'opacity,transform' }
      );
    });
  }

  /** Pasa de En vivo a Simulado congelando el instante actual (reloj único). */
  onSimulated(): void {
    if (this.clock.isLive()) this.clock.setSimTime(this.clock.simTime());
    this.announcement.set('Tiempo simulado. Ajusta la hora o la fecha.');
  }

  onSlider(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.clock.setSliderMinutes(value);
  }

  onDate(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (value) this.clock.setDate(value);
  }

  onNow(): void {
    // «Ahora» vuelve a la hora real (reloj único).
    this.clock.goLive();
    this.announcement.set('Hora real, modo En vivo');
  }

  toggleGeoPanel(): void {
    this.panelTab.set('mapa');
    this.geoOpen.update((v) => !v);
  }

  /** Título del panel contextual según el icono activo de la barra. */
  readonly panelTitle = computed(() =>
    this.panelTab() === 'tiempo'
      ? 'Tiempo'
      : this.panelTab() === 'lugares'
        ? 'Lugares'
        : this.panelTab() === 'mapa'
          ? 'Mapa'
          : 'Capas'
  );

  /** Un icono de grupo está activo solo si su panel está abierto a la vista. */
  isPanelTabActive(tab: 'tiempo' | 'lugares' | 'mapa' | 'capas'): boolean {
    return !this.deckCollapsed() && this.panelTab() === tab;
  }

  /**
   * Icono de grupo de la barra: abre su panel o lo cierra si ya está abierto.
   * Abrir no cambia el tamaño del globo: el panel flota sobre el escenario.
   */
  onRailTab(tab: 'tiempo' | 'lugares' | 'mapa' | 'capas'): void {
    if (this.isPanelTabActive(tab)) {
      this.deckCollapsed.set(true);
    } else {
      const wasOpen = !this.deckCollapsed();
      this.panelTab.set(tab);
      this.deckCollapsed.set(false);
      if (!wasOpen || this.panelTab() === tab) this.animateDeckOpen();
    }
    this.refreshLayout();
  }

  /** Cambia de grupo de controles (Fase 1). No duplica ningún control. */
  setPanelTab(tab: 'tiempo' | 'lugares' | 'mapa' | 'capas'): void {
    this.panelTab.set(tab);
    this.deckCollapsed.set(false);
    this.animateDeckOpen();
  }

  /**
   * Arrastre de la hoja inferior (móvil / tablet vertical): bajar la cabecera
   * la sigue con el dedo y, si pasa de 48 px o del 25 % de su alto, se pliega.
   * El arrastre no rota el globo: la hoja está fuera del canvas.
   */
  onDeckDragStart(event: PointerEvent): void {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const hojaInferior =
      window.matchMedia('(max-width: 640px)').matches ||
      window.matchMedia('(max-width: 1024px) and (orientation: portrait)').matches;
    if (!hojaInferior) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const deck = (event.currentTarget as HTMLElement).closest('.controldeck') as HTMLElement | null;
    if (!deck) return;
    const pointerId = event.pointerId;
    const startY = event.clientY;
    const height = deck.offsetHeight;
    deck.style.transition = 'none';
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const delta = Math.max(0, ev.clientY - startY);
      deck.style.transform = `translateY(${Math.min(delta, height)}px)`;
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      deck.style.transition = '';
      deck.style.transform = '';
      const delta = Math.max(0, ev.clientY - startY);
      if (delta > Math.max(48, height * 0.25)) {
        this.deckCollapsed.set(true);
        this.refreshLayout();
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  /** Pliega o despliega el panel de controles (cierre con X o el icono activo). */
  toggleDeck(): void {
    this.deckCollapsed.update((v) => !v);
    // El panel cambia de tamaño: las etiquetas deben repartirse en el espacio
    // libre nuevo, no quedarse debajo de él.
    this.refreshLayout();
  }

  /**
   * Recalcado diferido del espacio libre: mide la hoja y reparte las
   * etiquetas. Se usa tras abrir, cerrar, cambiar de pestaña o arrastrar la hoja.
   */
  private refreshLayout(): void {
    window.setTimeout(() => {
      this.syncBottomInset();
      this.bridge.refreshLabels();
    }, 60);
  }

  /**
   * Franja inferior que ocupa la hoja abierta en móvil o tablet vertical.
   * El motor reencuadra el planeta sobre ese espacio libre y restaura el
   * encuadre exacto al plegar la hoja. En escritorio y tablet horizontal es 0.
   */
  private syncBottomInset(): void {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const hojaInferior =
      window.matchMedia('(max-width: 640px)').matches ||
      window.matchMedia('(max-width: 1024px) and (orientation: portrait)').matches;
    let alto = 0;
    if (hojaInferior && !this.deckCollapsed()) {
      const deck = document.querySelector('.controldeck') as HTMLElement | null;
      const canvas = this.stage?.nativeElement?.querySelector('canvas') as HTMLElement | null;
      if (deck) {
        if (canvas) {
          // La hoja flota sobre el canvas: la franja reservada es lo que tapa
          // del canvas (su borde inferior menos el borde superior de la hoja).
          const rc = canvas.getBoundingClientRect();
          const rd = deck.getBoundingClientRect();
          alto = Math.min(rc.height, Math.max(0, Math.ceil(rc.bottom - rd.top)));
        } else {
          alto = Math.ceil(deck.getBoundingClientRect().height);
        }
      }
    }
    this.bridge.setBottomInset(alto);
  }

  private resizeTimer: number | null = null;

  /** Cambio de tamaño u orientación: la hoja puede cambiar de alto o de sitio. */
  @HostListener('window:resize')
  onViewportResize(): void {
    if (this.resizeTimer !== null) window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      this.resizeTimer = null;
      this.syncBottomInset();
    }, 180);
  }

  /** Gestión centralizada de Escape según el estado real de Atlas. */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    // 1. Portal inmersivo: primero cerrar el portal.
    if (this.immersivePhase() !== 'idle' || this.immersiveOpen()) {
      this.closeImmersive();
      return;
    }
    // 2. Vista mundial: cerrar auxiliares sin navegar, del más local al más
    //    general (resultados → regiones → detalle geográfico → accesibilidad).
    if (this.searchOpen()) { this.searchOpen.set(false); this.searchActiveIndex.set(-1); return; }
    if (this.regionsOpen()) { this.regionsOpen.set(false); return; }
    if (this.geoOpen()) {
      this.geoOpen.set(false);
      this.geoMenuBtn?.nativeElement.focus();
      return;
    }
    if (this.a11yOpen()) { this.a11yOpen.set(false); return; }
    // 3. Panel de controles abierto (hoja inferior incluida): se pliega antes
    //    de navegar. En país, el primer Escape cierra el panel y el siguiente
    //    vuelve a Mundo.
    if (!this.deckCollapsed()) {
      this.deckCollapsed.set(true);
      this.refreshLayout();
      return;
    }
    // 4. Vista de país sin panel abierto: regresar al mundo.
    if (this.navLevel() === 'country') {
      this.goToWorld();
    }
  }

  /** Espacio = pausa/reanudar mientras el visor está abierto. */
  @HostListener('document:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.key !== ' ' && event.code !== 'Space') return;
    if (this.immersivePhase() === 'idle') return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'BUTTON' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) return;
    event.preventDefault();
    this.togglePlay();
  }

  /**
   * Cierra al hacer clic fuera del menú. El propio botón de apertura está
   * dentro del panel, así que su clic no lo vuelve a cerrar: lo gestiona
   * solo `toggleGeoPanel`.
   */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.searchOpen()) {
      const box = (event.target as HTMLElement | null)?.closest?.('.destsearch');
      if (!box) {
        this.searchOpen.set(false);
        this.searchActiveIndex.set(-1);
      }
    }
    if (!this.geoOpen()) return;
    const target = event.target as HTMLElement | null;
    const inside = !!target?.closest?.('.geopanel');
    const onToggle = target === this.geoMenuBtn?.nativeElement || !!target?.closest?.('.geo-toggle');
    if (!inside && !onToggle) this.geoOpen.set(false);
  }

  /** Interruptor de una capa configurable (nubes, líneas o fronteras). */
  toggleGeo(key: 'clouds' | 'lines' | 'borders'): void {
    const next = normalizeGeoState({ ...this.geo(), [key]: !this.geo()[key] });
    this.geo.set(next);
    this.activePreset.set(null);
    this.bridge.setGeoState(next);
    const label = key === 'clouds' ? 'Nubes' : key === 'lines' ? 'Líneas geográficas' : 'Divisiones entre países';
    this.announcement.set(`${label}: ${next[key] ? 'activadas' : 'desactivadas'}`);
  }

  onPreset(preset: GeoPreset): void {
    const next = normalizeGeoState(applyGeoPreset(preset, this.geo()));
    this.geo.set(next);
    this.activePreset.set(preset);
    this.bridge.setGeoState(next);
    const label = this.presets.find((p) => p.id === preset)?.label ?? preset;
    this.announcement.set(`Configuración geográfica: ${label}`);
  }

  /**
   * Ajuste fino genérico (conservado para pruebas y uso interno). Los nombres
   * no se pueden apagar: cualquier intento deja `labels: true`.
   */
  onGeoToggle(key: keyof GeoLayerState, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const next = normalizeGeoState({ ...this.geo(), [key]: checked });
    this.geo.set(next);
    this.activePreset.set(null);
    this.bridge.setGeoState(next);
  }

  onGeoStep(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    const step = (GRID_STEPS as readonly number[]).includes(value) ? (value as (typeof GRID_STEPS)[number]) : 30;
    const next = normalizeGeoState({ ...this.geo(), gridStep: step, grid: true });
    this.geo.set(next);
    this.activePreset.set(null);
    this.bridge.setGeoState(next);
  }

  clearCountry(): void {
    this.selectedCountry.set(null);
    this.announcement.set('Sin país seleccionado');
    this.bridge.clearCountry();
  }

  /** Fase 2: entra al nivel PAÍS (búsqueda/lista/doble clic ya pasaron por el motor). */
  goToCountry(pais: string): void {
    if (!pais) return;
    this.navLevel.set('country');
    this.navCountry.set(pais);
    this.panelTab.set('lugares');
    this.bridge.enterCountry(pais);
    this.syncAudioContext();
    this.announcement.set(`${pais}. ${this.destinosDelPais().length} destinos del catálogo.`);
  }

  /** Fase 2: regreso PAÍS → MUNDO (restaura la cámara del mundo en el motor). */
  goToWorld(): void {
    if (this.navLevel() === 'world') return;
    // Cerrar auxiliares para restaurar los controles de nivel mundial.
    this.geoOpen.set(false);
    this.regionsOpen.set(false);
    this.searchOpen.set(false);
    this.searchActiveIndex.set(-1);
    this.navLevel.set('world');
    this.navCountry.set(null);
    this.selectedDestinoId.set(null);
    this.bridge.exitToWorld();
    this.syncAudioContext();
    this.announcement.set('Vista del mundo');
  }

  /** Diagnóstico del nivel jerárquico (Fase 2, auditoría). */
  navShellDiagnostics(): { level: NavLevel; country: string | null; destinoIds: number[] } {
    return {
      level: this.navLevel(),
      country: this.navCountry(),
      destinoIds: this.destinosDelPais().map((d) => d.id),
    };
  }

  /** Diagnósticos de auditoría (etiquetas y selección), solo lectura. */
  auditDiagnostics(): { pick: unknown; labels: unknown; video: unknown; immersive: unknown; nav: unknown } {
    return {
      pick: this.bridge.pickDiagnostic(),
      labels: this.bridge.labelDiagnostics(),
      video: this.bridge.videoDiagnostics(),
      nav: this.bridge.navDiagnostics(),
      immersive: this.immersiveHost?.diagnostics() ?? { activeDecoders: 0, state: 'idle', destinoId: null },
    };
  }

  /** Destinos de una región geográfica (sin tocar el catálogo oficial). */
  destinosOf(regionId: GeoRegionId): readonly Destino[] {
    return destinosByGeoRegion(regionId);
  }

  hasVideo(destinoId: number): boolean {
    return mediaFor(destinoId) !== undefined;
  }

  toggleRegionsPanel(): void {
    this.panelTab.set('lugares');
    this.regionsOpen.update((v) => !v);
  }

  /**
   * Enfoca la cámara en el destino y lo deja seleccionado (Fase 1):
   * selección ≠ entrada al vídeo. El motor reclama la selección con
   * focusDestination; selectDestination emite el evento para que la
   * tarjeta y el marcador queden sincronizados sin abrir el visor.
   */
  focusDestino(destinoId: number): void {
    const destino = getDestino(destinoId);
    if (!destino) return;
    this.selectedDestinoId.set(destinoId);
    this.bridge.focusDestination(destinoId);
    this.bridge.selectDestination(destinoId);
    this.syncAudioContext();
    this.announcement.set(destino.nombre + ', ' + destino.pais + '. Destino seleccionado.');
  }

  /** «Ver en el globo» de la tarjeta: recentra la cámara en el seleccionado. */
  focusSelectedDestino(): void {
    const id = this.selectedDestinoId();
    if (id !== null) this.focusDestino(id);
  }

  /** Quita la selección de destino (el motor también retira el marcador). */
  clearSelectedDestino(): void {
    this.selectedDestinoId.set(null);
    this.bridge.clearDestinationSelection();
    this.syncAudioContext();
    this.announcement.set('Sin destino seleccionado');
  }

  /** Diagnóstico de la selección de Fase 1 para auditoría/pruebas. */
  destinationShellDiagnostics(): { selectedDestinoId: number | null; searchQuery: string; searchResults: number; panelTab: string } {
    return {
      selectedDestinoId: this.selectedDestinoId(),
      searchQuery: this.searchQuery(),
      searchResults: this.searchResults().length,
      panelTab: this.panelTab(),
    };
  }

  // --- Fase 1: búsqueda de destinos (catálogo oficial, sin red) ---

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
    this.searchOpen.set(true);
    this.searchActiveIndex.set(value.trim() && this.searchResults().length > 0 ? 0 : -1);
  }

  onSearchFocus(): void {
    if (this.searchQuery()) this.searchOpen.set(true);
  }

  /** Teclado en el buscador: ↑/↓ mueven, Enter elige, Escape cierra (Escape lo gestiona el host). */
  onSearchKeydown(event: KeyboardEvent): void {
    const results = this.searchResults();
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length === 0) return;
      this.searchOpen.set(true);
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const current = this.searchActiveIndex();
      const next = current < 0
        ? (delta > 0 ? 0 : results.length - 1)
        : (current + delta + results.length) % results.length;
      this.searchActiveIndex.set(next);
      return;
    }
    if (event.key === 'Enter') {
      const chosen = results[this.searchActiveIndex()] ?? results[0];
      if (chosen) {
        event.preventDefault();
        this.chooseSearchResult(chosen);
      }
    }
  }

  /** Elige un resultado: selecciona, lleva la cámara y NO abre el vídeo. */
  chooseSearchResult(destino: Destino): void {
    this.searchOpen.set(false);
    this.searchActiveIndex.set(-1);
    this.searchQuery.set('');
    this.panelTab.set('lugares');
    this.focusDestino(destino.id);
  }

  /** Limpia la búsqueda y devuelve el foco al campo. */
  clearSearch(): void {
    this.searchQuery.set('');
    this.searchOpen.set(false);
    this.searchActiveIndex.set(-1);
    this.searchInputRef?.nativeElement.focus();
  }

  /**
   * Abre la inmersión con viaje cinematográfico (C-01):
   * guarda la cámara → enfoca el destino (focusing) → expande la capa
   * desde la ventana circular (opening) → reproduce (immersive).
   * Un token por apertura invalida cualquier carga anterior (H-04).
   */
  openImmersive(destinoId: number, _userGesture = false): void {
    const destino = getDestino(destinoId);
    const media = mediaFor(destinoId);
    if (!destino || !media) return;
    if (!this.machine.canOpen(destinoId)) return;
    this.travelTween?.kill();
    this.travelTween = null;
    this.bridge.saveCamera();
    this.previousFocus = (document.activeElement as HTMLElement | null) ?? null;
    const token = this.machine.beginOpen(destinoId);
    this.openToken = token;
    this.immersivePhase.set('focusing');
    this.immersiveDestinoId.set(destinoId);
    this.immersiveTitle.set(`${destino.nombre} · ${destino.pais}`);
    this.immersiveState.set('loading');
    this.immersiveMuted.set(false);
    this.soundOn.set(true);
    this.ambientPanelOpen.set(false);
    this.setAmbientLevel(0, 0);
    this.loadAmbientPalette(destinoId);
    this.detachAudioUnlock();
    this.audioBlocked = false;
    // Origen real de la ventana visible (para la expansión); si no hay
    // ventana en pantalla, la capa nace a pantalla completa sin animación.
    const origin = this.windowRectFor(destinoId);
    const reduced = this.motion.reduced();
    this.immersiveOpen.set(true);
    this.playback.set({ playing: false, ended: false, muted: false, currentTime: 0, duration: 0 });
    // Foco de cámara: el bucle único del motor consume el movimiento.
    this.bridge.focusDestinationAt(destinoId, reduced ? 1.9 : 1.55);
    // C-01 (causa raíz verificada en Chrome real): con el canvas pintando a
    // pantalla completa tras la capa, el primer arranque HLS nativo se
    // quedaba en readyState 0 (red abortada) de forma sistemática; al
    // ocultar el canvas y liberar las previas antes de decodificar, el
    // vídeo arranca 1920×1080 en todos los intentos. La suspensión libera
    // las previas y detiene el render; la cámara se restaura al salir.
    this.bridge.setImmersiveActive(true);
    // Solo los 7 destinos con audio en el derivado HLS mantienen el ambiente
    // apagado (el vídeo trae su propio sonido). El resto sigue con ambiente.
    const keepAmbientAudio = ![3, 6, 18, 26, 27, 28, 40].includes(destinoId);
    this.audio.setContext({ scope: 'destination', country: destino.pais, destinoId });
    this.audio.setImmersiveActive(true, keepAmbientAudio);
    setTimeout(() => {
      if (token !== this.openToken) return;
      const root = this.immersiveRootRef?.nativeElement;
      const videoEl = this.immersiveVideoRef?.nativeElement;
      if (!videoEl) return;
      this.ensureHost(videoEl, destinoId, token);
      // Pantalla completa nativa si el navegador la permite; si no, la capa
      // ya ocupa el viewport por CSS (sin depender de la API). Se pide antes
      // de decodificar: el gesto del usuario sigue vigente en este tick.
      // La capa CSS ocupa el viewport (sin API nativa): la API rompía la
      // decodificación HLS en Chrome headless al entrar en fullscreen.
      this.tryFullscreen(root ?? null, false);
      void this.immersiveHost?.open(destinoId, media);
      if (!root) {
        if (this.machine.advanceToOpening(token)) this.immersivePhase.set('opening');
        if (this.machine.enterImmersive(token)) this.immersivePhase.set('immersive');
        this.setAmbientLevel(this.ambientOn() ? 0.85 : 0, 0.35);
        this.tryAttachAmbient();
        return;
      }
      const frame = root.querySelector('.immersive-frame') as HTMLElement | null;
      if (frame) {
        this.attachParallax(frame);
        this.applySolarTint(destino, frame);
      }
      if (!frame) {
        gsap.set(root, { clearProps: 'transform,clipPath' });
        if (this.machine.advanceToOpening(token)) this.immersivePhase.set('opening');
        if (this.machine.enterImmersive(token)) this.immersivePhase.set('immersive');
        this.setAmbientLevel(this.ambientOn() ? 0.85 : 0, 0.35);
        this.tryAttachAmbient();
        return;
      }
      // Portal de luz: capa DOM/SVG con la línea de tiempo GSAP existente.
      // No crea renderer, bucle ni ticker. El canvas WebGL sigue debajo y
      // solo pinta la luz cuando el HLS ya reproduce (C-01).
      if (this.machine.advanceToOpening(token)) this.immersivePhase.set('opening');
      this.portalToken = token;
      this.portal?.destroy();
      this.portal = new PortalOverlay(frame, videoEl, {
        tier: this.tier,
        reducedMotion: this.motion.reduced(),
        posterUrl: media.posterUrl,
        origin,
      });
      this.setAmbientLevel(0, 0);

      this.portal.playIntro(() => this.beginPortalReveal(token));
    }, 0);
  }

  /** El prólogo terminó: se espera al primer fotograma real para revelar. */
  private beginPortalReveal(token: number): void {

    if (token !== this.openToken || token !== this.portalToken) return;
    this.revealWhenReady(token, 0);
  }

  private revealWhenReady(token: number, tries: number): void {
    if (token !== this.openToken || token !== this.portalToken) return;
    const video = this.immersiveVideoRef?.nativeElement ?? this.immersiveVideoEl;
    const ready = !!video && video.readyState >= 2;
    if (!ready && tries < 30) {
      setTimeout(() => this.revealWhenReady(token, tries + 1), 150);
      return;
    }
    if (token !== this.openToken || !this.portal) return;

    // El vídeo se reprodujo escondido tras el portal para conservar el permiso
    // de audio del gesto. Se rebobina al primer fotograma justo antes de
    // revelarlo: el portal no se come los primeros segundos.
    try {
      this.immersiveHost?.seek(0);
    } catch {
      /* todavía sin datos: el host gestionará el error */
    }
    this.setAmbientLevel(this.ambientOn() ? 0.35 : 0, 0.5);
    this.portal.beginReveal(() => this.finishPortalReveal(token));
  }

  private finishPortalReveal(token: number): void {

    if (token !== this.openToken || token !== this.portalToken) return;
    if (this.machine.enterImmersive(token)) this.immersivePhase.set('immersive');
    this.setAmbientLevel(this.ambientOn() ? 0.85 : 0, 0.7);
    this.tryAttachAmbient();
  }

  private tryFullscreen(root: HTMLElement | null, userGesture = false): void {
    if (!root) return;
    // Sin gesto del usuario (apertura desde el panel tras un foco, o por
    // programa) el navegador puede negar el fullscreen; la capa CSS ya
    // ocupa el viewport, así que no lo forzamos. Con gesto (clic en la
    // ventana o en «Ver vídeo») sí se pide la API nativa.
    if (!userGesture) return;
    try {
      if (!document.fullscreenElement) {
        const p = (root as HTMLElement & { requestFullscreen?: () => Promise<void> }).requestFullscreen?.();
        if (p && typeof p.catch === 'function') p.catch(() => undefined);
        this.enteredFullscreen = true;
      }
    } catch { /* sin pantalla completa: manda el CSS */ }
  }

  private exitFullscreen(): void {
    try {
      if (this.enteredFullscreen && document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => undefined);
      }
    } catch { /* noop */ }
    this.enteredFullscreen = false;
  }

  /**
   * Cierra con regreso cinematográfico (H-05): detiene el vídeo, libera el
   * decodificador, sale de fullscreen, restaura la cámara guardada y vuelve
   * a IDLE. Un token de cierre hace ignorar aperturas tardías.
   */
  closeImmersive(): void {
    if (this.immersivePhase() === 'idle' && !this.immersiveOpen()) {
      this.immersiveHost?.close();
      return;
    }
    this.travelTween?.kill();
    this.travelTween = null;
    this.openToken = 0;
    this.portalToken++;
    const token = this.machine.beginClose();
    this.closeToken = token;
    this.immersivePhase.set('closing');

    // La luz se recoge hacia el portal mientras el cierre avanza.
    this.setAmbientLevel(0, 0.45);
    this.immersiveHost?.close();
    this.exitFullscreen();
    const portal = this.portal;
    const finish = () => {
      if (token !== this.closeToken) return;
      this.machine.finishClose(token);
      this.immersivePhase.set('idle');
      this.immersiveOpen.set(false);
      this.immersiveDestinoId.set(null);
      this.immersiveTitle.set('');
      this.immersiveState.set('idle');
      this.immersiveMuted.set(true);
      this.soundOn.set(false);
      this.audioBlocked = false;
      this.detachAudioUnlock();
      this.immersiveRadius.set(0);
      this.ambientPanelOpen.set(false);
      this.setAmbientLevel(0, 0);
      this.portal?.destroy();
      this.portal = null;
      this.detachAmbient();
      this.detachParallax();
      // Des-suspensión al final: el globo aparece cuando el portal ya se
      // cerró, sin que su movimiento se vea por debajo de la magia.
      this.bridge.setImmersiveActive(false);
      // El ambiente vuelve solo si el contexto sigue siendo válido.
      this.audio.setImmersiveActive(false);
      this.syncAudioContext();
      this.bridge.restoreCamera();
      this.previousFocus?.focus?.();
    };
    if (this.motion.reduced() || !portal) {
      const root = this.immersiveRootRef?.nativeElement;
      if (!root || this.motion.reduced()) { finish(); return; }
      this.closeTween = gsap.to(root, {
        opacity: 0,
        duration: 0.35,
        ease: 'power2.inOut',
        onComplete: finish,
        onInterrupt: () => finish(),
      });
      return;
    }
    // Regreso propio: el paisaje se recoge, los anillos vuelven y el núcleo
    // se cierra sobre la cámara restaurada.
    this.portalToken++;
    portal.close(finish);
  }

  /** Reintenta la carga del destino actual desde el estado de error. */
  retryImmersive(): void {
    const id = this.immersiveDestinoId();
    if (id === null) return;
    // Fuerza una apertura nueva: sale de error y reinicia el viaje corto.
    this.machine.reset();
    this.immersivePhase.set('idle');
    this.immersiveOpen.set(false);
    this.openToken = 0;
    this.openImmersive(id);
  }

  /** Pausa/reanuda (H-02). El estado visual lee el elemento real. */
  togglePlay(): void {
    this.immersiveHost?.togglePlay();
    this.syncPlayback();
  }

  /** Sincroniza los controles con el estado real del `<video>`. */
  syncPlayback(): void {
    const pb = this.immersiveHost?.playback();
    if (pb) {
      this.playback.set(pb);
      this.immersiveMuted.set(pb.muted);
      this.soundOn.set(!pb.muted);
      // La máscara circular del portal debe persistir durante toda la
      // reproducción: se reaplica por si algún estado la dejó sin efecto.
      if (this.portal) this.portal.refreshMask();
      // Sin reproducción no se analiza nada: la luz se congela en su última
      // imagen y el pase deja de dibujar hasta reanudar.
      if (this.ambientAttached) {
        this.bridge.setAmbientOpacity(pb.playing ? this.ambientRamp.value : 0);
      }
    }
  }

  /** Enciende o apaga la iluminación ambiental del visor. */
  toggleAmbient(): void {
    const next = !this.ambientOn();
    this.ambientOn.set(next);
    if (!next) {
      this.ambientPanelOpen.set(false);
      this.setAmbientLevel(0, 0.3);
      this.detachAmbient();
      return;
    }
    this.ambientPanelOpen.update((v) => !v);
    this.setAmbientLevel(this.immersivePhase() === 'immersive' ? 0.85 : 0.35, 0.5);
    this.tryAttachAmbient();
  }

  onAmbientIntensity(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.ambientIntensity.set(Math.min(100, Math.max(0, value)));
    this.pushAmbientParams();
  }

  onAmbientBlur(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.ambientBlur.set(Math.min(100, Math.max(0, value)));
    this.pushAmbientParams();
  }

  onAmbientSaturation(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.ambientSaturation.set(Math.min(150, Math.max(0, value)));
    this.pushAmbientParams();
  }

  onAmbientDiffusion(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.ambientDiffusion.set(Math.min(100, Math.max(0, value)));
    this.pushAmbientParams();
  }

  /**
   * Paleta estática del póster (una vez por destino). Es el respaldo bajo el
   * vídeo: garantiza que nunca haya negro puro aunque el motor no dibuje.
   */
  private loadAmbientPalette(destinoId: number): void {
    const url = mediaFor(destinoId)?.posterUrl;
    const token = ++this.paletteToken;
    this.ambientPalette.set('none');
    this.ambientImage.set('');
    if (!url) return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (token !== this.paletteToken) return;
      try {
        this.ambientPalette.set(paletteBackground(samplePalette(img)));
        this.ambientImage.set(paletteImage(img));
      } catch {
        this.ambientPalette.set('none');
        this.ambientImage.set('');
      }
    };
    img.onerror = () => {
      if (token === this.paletteToken) {
        this.ambientPalette.set('none');
        this.ambientImage.set('');
      }
    };
    img.src = url;
  }

  private pushAmbientParams(): void {
    this.bridge.setAmbientParams({
      intensity: this.ambientIntensity(),
      blur: this.ambientBlur(),
      saturation: this.ambientSaturation(),
      diffusion: this.ambientDiffusion(),
    });
  }

  /** Rampa de la luz por fases; con movimiento reducido, cambio directo. */
  private setAmbientLevel(value: number, durationS: number): void {
    const target = Math.min(1, Math.max(0, value));
    this.ambientTween?.kill();
    this.ambientTween = null;
    const apply = (v: number): void => {
      this.ambientRamp.value = v;
      this.ambientOpacity.set(v);
      this.bridge.setAmbientOpacity(v);
    };
    if (durationS <= 0 || this.motion.reduced()) {
      apply(target);
      return;
    }
    this.ambientTween = gsap.to(this.ambientRamp, {
      value: target,
      duration: durationS,
      ease: 'power2.out',
      overwrite: true,
      onUpdate: () => apply(this.ambientRamp.value),
    });
  }

  /**
   * Conecta el canvas del motor dentro del visor. Solo cuando el vídeo ya
   * reproduce: el arranque de HLS necesita el canvas libre (C-01).
   */
  private tryAttachAmbient(): void {
    if (this.ambientAttached || !this.ambientOn() || this.tier === 'T3') return;
    const root = this.immersiveRootRef?.nativeElement;
    const frame = root?.querySelector('.immersive-frame') as HTMLElement | null;
    const video = this.immersiveVideoRef?.nativeElement ?? this.immersiveVideoEl;
    if (!frame || !video) return;
    if (this.immersiveState() !== 'playing' && video.readyState < 2) return;
    this.bridge.attachAmbient(frame, video);
    this.bridge.setAmbientParams({
      intensity: this.ambientIntensity(),
      blur: this.ambientBlur(),
      saturation: this.ambientSaturation(),
      diffusion: this.ambientDiffusion(),
    });
    this.bridge.setAmbientOpacity(this.ambientRamp.value);
    this.ambientAttached = true;
  }

  private detachAmbient(): void {
    if (!this.ambientAttached) return;
    this.bridge.detachAmbient();
    this.ambientAttached = false;
  }

  /** Micro paralaje entre estrellas, luz y vídeo. Sutil y ligero. */
  private attachParallax(frame: HTMLElement): void {
    if (this.parallaxHandler) return;
    let raf = 0;
    let lastX = 0;
    let lastY = 0;
    this.parallaxHandler = (e: PointerEvent) => {
      const rect = frame.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      lastX = (e.clientX - cx) / Math.max(1, rect.width / 2);
      lastY = (e.clientY - cy) / Math.max(1, rect.height / 2);
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const rx = Math.max(-1, Math.min(1, lastX));
        const ry = Math.max(-1, Math.min(1, lastY));
        frame.style.setProperty('--px', rx.toFixed(3));
        frame.style.setProperty('--py', ry.toFixed(3));
      });
    };
    window.addEventListener('pointermove', this.parallaxHandler, { passive: true });
  }

  private detachParallax(): void {
    if (!this.parallaxHandler) return;
    window.removeEventListener('pointermove', this.parallaxHandler);
    this.parallaxHandler = null;
  }

  /** Sello Atlas: el abismo se tiñe según la luz solar real del destino. */
  private applySolarTint(destino: { lat: number; lon: number; tz: string }, frame: HTMLElement): void {
    try {
      const sun = localSun(new Date(this.clock.simTime()), destino.lat, destino.lon);
      const alt = sun.altitudeDeg;
      // 0..1 brillo de escena según altura solar.
      const bright = Math.min(1, Math.max(0, (alt + 10) / 50));
      let tint = '#087E91'; // día
      if (alt < -5) tint = '#082C43'; // noche
      else if (alt < 15) tint = '#D4A857'; // atardecer/amanecer
      frame.style.setProperty('--solar-tint', tint);
      frame.style.setProperty('--solar-bright', bright.toFixed(3));
    } catch {
      frame.style.setProperty('--solar-tint', '#087E91');
      frame.style.setProperty('--solar-bright', '0.5');
    }
  }

  /** Valor 0–1000 del control de progreso. */
  progressValue(): number {
    const pb = this.playback();
    if (!Number.isFinite(pb.duration) || pb.duration <= 0) return 0;
    return Math.round((pb.currentTime / pb.duration) * 1000);
  }

  /** Tiempo actual/total legible (`mm:ss / mm:ss`). */
  progressLabel(): string {
    const pb = this.playback();
    return `${formatTime(pb.currentTime)} / ${formatTime(pb.duration)}`;
  }

  /** Busca en el vídeo según el control de progreso (L-02). */
  onSeek(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = Number(input.value);
    const pb = this.immersiveHost?.playback();
    if (!pb || !Number.isFinite(pb.duration) || pb.duration <= 0) return;
    this.immersiveHost?.seek((value / 1000) * pb.duration);
    this.syncPlayback();
  }

  /** El sonido solo cambia con acción explícita; reinicia si terminó (H-03). */
  toggleSound(): void {
    const video = this.immersiveVideoRef?.nativeElement ?? this.immersiveVideoEl;
    if (!video) return;
    const next = !video.muted;
    // Un clic manual manda: cancela cualquier desbloqueo automático pendiente.
    this.audioBlocked = false;
    this.detachAudioUnlock();
    this.immersiveHost?.setMuted(next);
    // Si el host no tenía el elemento, aplica directo con reinicio.
    if (!this.immersiveHost) {
      video.muted = next;
      if (!next && (video.paused || video.ended)) {
        if (video.ended) { try { video.currentTime = 0; } catch { /* noop */ } }
        void video.play().catch(() => undefined);
      }
    }
    this.syncPlayback();
  }

  /**
   * Desbloqueo de sonido (política de autoplay): tras un rechazo del
   * navegador se escucha UNA interacción válida del usuario y se activa el
   * sonido si la inmersión sigue abierta. Nunca suena solo.
   */
  private attachAudioUnlock(): void {
    if (this.audioUnlockHandler) return;
    this.audioUnlockHandler = (ev?: Event) => {
      // El botón de sonido tiene su propia lógica: si el primer gesto es ese
      // clic, no se desbloquea aquí (evita un doble cambio de estado).
      const target = ev?.target as HTMLElement | null;
      if (target?.closest?.('.immersive-sound')) return;
      this.unlockAudio();
    };
    document.addEventListener('pointerdown', this.audioUnlockHandler, { capture: true });
    document.addEventListener('keydown', this.audioUnlockHandler, { capture: true });
  }

  private detachAudioUnlock(): void {
    if (!this.audioUnlockHandler) return;
    document.removeEventListener('pointerdown', this.audioUnlockHandler, { capture: true });
    document.removeEventListener('keydown', this.audioUnlockHandler, { capture: true });
    this.audioUnlockHandler = null;
  }

  private unlockAudio(): void {
    this.detachAudioUnlock();
    const wasBlocked = this.audioBlocked;
    this.audioBlocked = false;
    if (!wasBlocked || this.immersivePhase() === 'idle') return;
    if (!this.immersiveHost) return;
    this.immersiveHost.setMuted(false);
    this.syncPlayback();
    this.announcement.set('Sonido activado');
  }

  /** Diagnóstico de la máquina inmersiva (auditoría/pruebas). */
  immersiveMachineDiagnostics(): { phase: ImmersivePhase; destinoId: number | null; token: number } {
    return this.machine.snapshot();
  }

  /** Origen de una ventana circular: rect del elemento para la expansión. */
  private windowRectFor(destinoId: number): DOMRect | null {
    const el = this.stage.nativeElement.querySelector(
      `video[data-video-destino="${destinoId}"]`
    );
    return el ? (el as HTMLElement).getBoundingClientRect() : null;
  }

  /** Crea (o reutiliza) el host con el token vigente como guardia. */
  private ensureHost(videoEl: HTMLVideoElement, destinoId: number, token: number): void {
    // Host nuevo por apertura: su callback captura el token vigente y el
    // anterior se destruye (una sola instancia viva; H-04 sin fugas).
    this.immersiveHost?.destroy();
    this.immersiveHost = new VideoImmersiveHost({
      video: videoEl,
      posterEl: null,
      onState: (state, id) => {
        if (token !== this.openToken) return;
        if (id !== null && id !== destinoId) return;
        this.immersiveState.set(state);
        if (state === 'error') {
          if (this.machine.enterError(token)) this.immersivePhase.set('error');
        } else if (state === 'playing') {
          // Durante el portal NO se entra en inmersivo: la fase la cierra la
          // revelación. Antes, el evento `playing` mostraba la interfaz y
          // subía la luz mientras el sello seguía girando.
          const inIntro = this.immersivePhase() === 'focusing' || this.immersivePhase() === 'opening';
          if (!inIntro && this.machine.enterImmersive(token)) this.immersivePhase.set('immersive');
          // El canvas solo entra cuando el HLS ya reproduce (C-01).
          this.tryAttachAmbient();
          if (this.ambientOn()) {
            this.setAmbientLevel(inIntro ? 0.35 : 0.85, 0.4);
          }
        }
      },
      onAudioBlocked: () => {
        if (token !== this.openToken) return;
        this.audioBlocked = true;
        this.immersiveMuted.set(true);
        this.soundOn.set(false);
        this.attachAudioUnlock();
        this.announcement.set(
          'El navegador bloqueó el sonido. Pulsa en la pantalla o en «Activar sonido» para oírlo.'
        );
      },
    });
    this.immersiveVideoEl = videoEl;
  }

  private handleEvent(event: AtlasEvent): void {
    // Fase 2: el motor ya acercó/recuperó la cámara; el cascarón espeja el nivel.
    if (event.type === 'nav-country-entered') {
      if (event.nameEs) {
        this.navLevel.set('country');
        this.navCountry.set(event.nameEs);
        if (this.panelTab() === 'tiempo') {
          this.panelTab.set('lugares');
          this.refreshLayout();
        }
        this.syncAudioContext();
        this.announcement.set(`${event.nameEs}. ${this.destinosDelPais().length} destinos del catálogo.`);
      }
      return;
    }
    if (event.type === 'nav-world-entered') {
      this.navLevel.set('world');
      this.navCountry.set(null);
      this.selectedDestinoId.set(null);
      this.syncAudioContext();
      this.announcement.set('Vista del mundo');
      return;
    }
    if (event.type === 'video-select') {
      this.openImmersive(event.destinoId, true);
      return;
    }
    switch (event.type) {
      case 'ready':
        this.ready.set(true);
        this.notice.set('');
        this.fallback2d.set(false);
        break;
      case 'webgl-unavailable':
        this.ready.set(false);
        this.fallback2d.set(true);
        this.notice.set(
          'La vista 3D no está disponible en este navegador. Puedes seguir explorando la sección.'
        );
        break;
      case 'error':
        this.ready.set(false);
        this.fallback2d.set(true);
        this.notice.set('No se pudo cargar el globo. Puedes seguir explorando la sección.');
        break;
      case 'tier-changed':
        // K-7/H-21: el motor reevaluó el perfil en caliente; el portal y el
        // resto del anfitrión usan el perfil vigente.
        this.tier = event.tier;
        break;
      case 'context-lost':
        // El contexto WebGL se perdió: la lista 2D toma el relevo hasta que
        // el motor lo recupere. El globo no se da por perdido.
        this.ready.set(false);
        this.fallback2d.set(true);
        this.notice.set('Se interrumpió la vista 3D. Puedes seguir explorando la lista.');
        break;
      case 'context-restored':
        this.fallback2d.set(false);
        this.notice.set('');
        break;
      case 'country-selected':
        this.selectedCountry.set({ nameEs: event.nameEs, iso: event.iso });
        this.announcement.set(
          event.iso ? `${event.nameEs} (${event.iso})` : event.nameEs
        );
        break;
      case 'country-cleared':
        this.selectedCountry.set(null);
        break;
      case 'destination-selected': {
        this.selectedDestinoId.set(event.destinoId);
        this.syncAudioContext();
        const destino = getDestino(event.destinoId);
        if (destino) this.announcement.set(destino.nombre + ', ' + destino.pais + '. Destino seleccionado.');
        break;
      }
      case 'destination-cleared':
        this.selectedDestinoId.set(null);
        this.syncAudioContext();
        break;
      default:
        break;
    }
  }
}

/** Formatea segundos como `m:ss`. */
function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
