/**
 * Niveles de rendimiento y techos de recursos (Fase 1).
 * Solo tipos y constantes: la detección real del nivel se implementa en F2/F5.
 * Fuente: DT-02 / DT-03 (CONTRATOS_DE_INTEGRACION_DEFINITIVOS.md §6).
 */

export type PerfTier = 'T0' | 'T1' | 'T2' | 'T3';

/** Previews simultáneos máximos en cualquier nivel (DT-02). */
export const MAX_PREVIEW_SLOTS = 2;

/** Decodificador inmersivo activo máximo (contrato §6). */
export const MAX_IMMERSIVE_DECODERS = 1;

/** Techo de ventanas con vídeo en T2 (DT-02). */
export const T2_MAX_VIDEO_WINDOWS = 2;

/** Doble buffer (actual + precarga) solo en Modo Vuelo y solo en T0/T1 (DT-03). */
export const DOUBLE_BUFFER_TIERS: readonly PerfTier[] = ['T0', 'T1'];

/**
 * Techo de ventanas con vídeo por nivel. `null` = sin cifra decidida todavía:
 * no se inventa un número; se fija al medir en F5 (QA §7 NO VERIFICADO).
 * Misión inmersiva: T3 (móvil, ancho < 640) sí muestra ventanas, pero solo
 * una, con el presupuesto mínimo; nunca cero, para no eliminar la
 * funcionalidad audiovisual en el teléfono (corrige H-06 de la auditoría).
 */
export const MAX_VIDEO_WINDOWS: Readonly<Record<PerfTier, number | null>> = {
  T0: null,
  T1: null,
  T2: T2_MAX_VIDEO_WINDOWS,
  T3: 1,
};

/**
 * Nivel provisional para el globo. Regla simple y **no calibrada** (Misión 10.1):
 * separa T3 (muy reducido), T2 (reducido), T1 (normal) y T0 (potente)
 * por ancho de ventana y núcleos. Los umbrales reales son NO VERIFICADO (QA §7).
 */
export function resolvePerfTier(width: number, cores: number): PerfTier {
  if (width < 640 || cores <= 2) return 'T3';
  if (width < 900 || cores <= 4) return 'T2';
  if (width >= 1400 && cores >= 8) return 'T0';
  return 'T1';
}
