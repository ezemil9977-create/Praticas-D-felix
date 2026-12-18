/**
 * Modelo de clip (Fase 4). Un clip tiene identidad propia y se relaciona con
 * un destino; no duplica los datos geográficos del destino.
 * DEC-008: el prototipo integra 8–12 clips reproducibles; el resto son
 * referencias catalogadas sin reproducción. «Integrado» exige URLs reales en
 * el manifiesto; una referencia o imagen nunca cuenta como integrado.
 */
import type { MediaKinds } from '../core/destino';

/** Estado de disponibilidad audiovisual de un destino (orden de madurez). */
export type ClipStatus =
  /** Catalogado en el XLSX; sin clip asociado declarado. */
  | 'cataloged'
  /** Existe un clip asociado (referencia), sin procesar. */
  | 'associated'
  /** Clip procesado (derivados listos), aún no integrado en la app. */
  | 'processed'
  /** Clip integrado para reproducción: el manifiesto declara URLs reales. */
  | 'integrated';

export interface Clip {
  /** Identidad propia estable del clip. */
  id: string;
  /** Destino oficial al que pertenece (1..50). */
  destinoId: number;
  /** Título del clip cuando la fuente lo declara; vacío si no consta. */
  title: string;
  status: ClipStatus;
  /**
   * Procedencia documentada del material (archivo maestro, licencia y
   * origen). Obligatoria para que un clip `integrated` sea reproducible:
   * sin procedencia verificable no se ofrece reproducción.
   */
  source?: string;
  /** Medios servibles; solo presente en estado `integrated`. */
  media?: MediaKinds;
}
