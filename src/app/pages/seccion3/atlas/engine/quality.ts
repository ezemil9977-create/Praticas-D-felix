import type { PerfTier } from '../core/perf-tier';

/**
 * Perfil visual por nivel de rendimiento (Misión 10.1 §7).
 * Todos los valores son provisionales hasta medir en móvil y T0/T3 (informe).
 * Ningún nivel usa más de una textura nocturna ni crea un renderer nuevo.
 */
export interface QualityProfile {
  readonly id: PerfTier;
  /** Techo de `devicePixelRatio`. */
  readonly pixelRatioCap: number;
  /** Anisotropía máxima solicitada al renderer. */
  readonly anisotropy: number;
  /** Lados de la esfera del planeta. */
  readonly segments: { readonly width: number; readonly height: number };
  /** Muestras MSAA del render target HDR (0 = sin MSAA). */
  readonly samples: number;
  /** Bloom de luces nocturnas y atmósfera. */
  readonly bloom: boolean;
  /** Divisor de resolución del bloom (2 = media resolución). */
  readonly bloomScale: number;
  /** Campo estelar procedural. */
  readonly stars: boolean;
  /** Capa de nubes. */
  readonly clouds: boolean;
  /** Fronteras internacionales (10m en T0, 50m en T1/T2…). */
  readonly borderDetail: '10m' | '50m' | null;
  /**
   * Etiquetas de países y referencias. Regla permanente del propietario:
   * los nombres de países permanecen activos en todos los perfiles, incluido
   * T3. Por eso este campo ya no puede ser `false` en ningún nivel; el
   * límite real de trabajo por perfil es `maxLabels` (y `maxCountryLabels`
   * para la densidad de nombres).
   */
  readonly labels: boolean;
  /** Máximo de etiquetas simultáneas. */
  readonly maxLabels: number;
  /**
   * Máximo de nombres de países simultáneos (subconjunto de `maxLabels`).
   * En T3 es una cifra pequeña (solución ligera): solo los países más
   * importantes por `labelrank`, frente a la cara visible.
   */
  readonly maxCountryLabels: number;
  /** Grilla adicional permitida. */
  readonly grid: boolean;
  /** Fuerza del realce de relieve (0 = sin relieve). */
  readonly relief: number;
  /** Capa exterior de dispersión atmosférica. */
  readonly outerGlow: boolean;
  /**
   * Iluminación ambiental del visor inmersivo con análisis reducido del
   * vídeo. En T3 se apaga: allí la luz es un degradado estático del póster,
   * sin WebGL ni trabajo por fotograma.
   */
  readonly ambient: boolean;
}

const T0: QualityProfile = {
  id: 'T0',
  // Presupuesto gráfico (H-19): la matriz DPR (evidencia-ronda-3-fase4b2/datos/matriz-dpr.json)
  // muestra que a DPR 2 T0 cae a 48-60 fps y el presupuesto recomendado es <= 3,5 Mpx
  // (pr <= 1,55). Cap 1,5 deja ~72 fps medios (62-82) y mantiene nitidez razonable en HiDPI.
  // No cambia la apariencia a DPR 1: solo topa el buffer en pantallas HiDPI.
  pixelRatioCap: 1.5,
  anisotropy: 16,
  segments: { width: 160, height: 100 },
  samples: 4,
  bloom: true,
  bloomScale: 2,
  stars: true,
  clouds: true,
  relief: 0.55,
  outerGlow: true,
  borderDetail: '10m',
  labels: true,
  maxLabels: 40,
  maxCountryLabels: 40,
  grid: true,
  ambient: true,
};

const T1: QualityProfile = {
  id: 'T1',
  // H-19: cap alineado con T0 (1,5) para mantener el orden no creciente de
  // caps por nivel y el presupuesto de ~3,5 Mpx en pantallas HiDPI.
  pixelRatioCap: 1.5,
  anisotropy: 8,
  segments: { width: 128, height: 80 },
  samples: 4,
  bloom: true,
  bloomScale: 2,
  stars: true,
  clouds: true,
  relief: 0.45,
  outerGlow: true,
  borderDetail: '50m',
  labels: true,
  maxLabels: 32,
  maxCountryLabels: 32,
  grid: true,
  ambient: true,
};

const T2: QualityProfile = {
  id: 'T2',
  pixelRatioCap: 1.25,
  anisotropy: 4,
  segments: { width: 64, height: 40 },
  samples: 0,
  bloom: false,
  bloomScale: 2,
  stars: true,
  clouds: true,
  relief: 0,
  outerGlow: false,
  borderDetail: '50m',
  labels: true,
  maxLabels: 24,
  maxCountryLabels: 24,
  grid: false,
  ambient: true,
};

const T3: QualityProfile = {
  id: 'T3',
  pixelRatioCap: 1,
  anisotropy: 2,
  segments: { width: 32, height: 24 },
  samples: 0,
  bloom: false,
  bloomScale: 2,
  stars: false,
  clouds: false,
  relief: 0,
  outerGlow: false,
  borderDetail: null,
  labels: true,
  maxLabels: 16,
  maxCountryLabels: 16,
  grid: false,
  ambient: false,
};

export const QUALITY_PROFILES: Readonly<Record<PerfTier, QualityProfile>> = {
  T0,
  T1,
  T2,
  T3,
};

/** Perfil del nivel pedido; nunca cae en `undefined`. */
export function qualityFor(tier: PerfTier): QualityProfile {
  return QUALITY_PROFILES[tier] ?? T1;
}
