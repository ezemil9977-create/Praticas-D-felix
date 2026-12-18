/**
 * Estado geográfico de la sesión (Misión 10.2 §6; actualización de menú).
 * Puro, sin Three ni Angular. Lo posee AtlasGlobe (señales) y se aplica al
 * motor por el puente. Una sola fuente de estado por capa.
 *
 * Regla permanente (autorización del propietario): los nombres de los
 * países (`labels`) siempre están activos. Ningún preset ni control puede
 * apagarlos, en ningún perfil T0–T3. El campo `labels` se conserva por
 * compatibilidad de contrato, pero `applyGeoPreset` y la interfaz lo fijan
 * siempre a `true`; `normalizeGeoState` repone `true` ante cualquier valor.
 */

export type GeoPreset = 'cinematic' | 'geographic' | 'exploration';

/** Intervalos de grilla ofrecidos en la interfaz. */
export const GRID_STEPS = [15, 30, 45, 90] as const;
export type GridStep = (typeof GRID_STEPS)[number];

export interface GeoLayerState {
  /** Nubes visibles (transición suave de opacidad en el motor). */
  clouds: boolean;
  /** Fronteras internacionales. */
  borders: boolean;
  /** Nombres de países (visibilidad según zoom y cara visible). */
  labels: boolean;
  /** Líneas principales (ecuador, trópicos, círculos, meridianos). */
  lines: boolean;
  /** Ecuador. */
  equator: boolean;
  /** Trópico de Cáncer y de Capricornio. */
  tropics: boolean;
  /** Círculo Polar Ártico y Antártico. */
  polarCircles: boolean;
  /** Meridiano de Greenwich. */
  greenwich: boolean;
  /** Antimeridiano. */
  antimeridian: boolean;
  /** Polos geográficos con marcador y nombre. */
  poles: boolean;
  /** Grilla adicional (paralelos y meridianos cada `gridStep`). */
  grid: boolean;
  /** Intervalo de la grilla adicional en grados. */
  gridStep: GridStep;
}

export const GEO_STATE_DEFAULT: GeoLayerState = {
  clouds: true,
  borders: false,
  labels: true,
  lines: true,
  equator: true,
  tropics: true,
  polarCircles: true,
  greenwich: true,
  antimeridian: true,
  poles: true,
  grid: false,
  gridStep: 30,
};

/**
 * Garantía de la regla permanente: pase lo que pase, los nombres quedan
 * activos. Se aplica en cada preset y en cada ajuste del motor.
 */
export function normalizeGeoState(state: GeoLayerState): GeoLayerState {
  return state.labels ? state : { ...state, labels: true };
}

/**
 * Presets (§6 + actualización). Son valores iniciales: no bloquean el
 * ajuste fino posterior de nubes, líneas ni fronteras. `Cinemático`
 * conserva la preferencia de nubes del usuario. Ninguno apaga los nombres:
 * los tres fijan `labels: true` vía `normalizeGeoState`.
 *
 * Comportamiento final por preset (nombres siempre activos):
 * - Cinemático: nubes según el usuario, fronteras, líneas y grilla apagadas.
 * - Geográfico: fronteras y líneas principales encendidas, grilla apagada.
 * - Exploración: fronteras, líneas principales y grilla encendidas.
 */
export function applyGeoPreset(preset: GeoPreset, current: GeoLayerState): GeoLayerState {
  const base = normalizeGeoState(current);
  switch (preset) {
    case 'cinematic':
      return normalizeGeoState({
        ...base,
        clouds: base.clouds,
        borders: false,
        lines: false,
        grid: false,
        poles: false,
      });
    case 'geographic':
      return normalizeGeoState({
        ...base,
        borders: true,
        lines: true,
        equator: true,
        tropics: true,
        polarCircles: true,
        greenwich: true,
        antimeridian: true,
        poles: true,
        grid: false,
      });
    case 'exploration':
      return normalizeGeoState({
        ...base,
        borders: true,
        lines: true,
        equator: true,
        tropics: true,
        polarCircles: true,
        greenwich: true,
        antimeridian: true,
        poles: true,
        grid: true,
      });
  }
}

export type GeoLineToggleKey =
  | 'equator'
  | 'tropics'
  | 'polarCircles'
  | 'greenwich'
  | 'antimeridian'
  | 'poles';
