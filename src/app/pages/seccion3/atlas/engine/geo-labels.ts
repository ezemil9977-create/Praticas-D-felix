import { latLngToVec3 } from '../core/geo';
import { GEO_LINES, NORTH_POLE, SOUTH_POLE } from '../core/geo-lines';
import type { CountrySet } from './geo-data';
import { shortLabel } from './geo-data';

/**
 * Etiquetas geográficas como sprites de texto generados en canvas (sin atlas
 * externo ni fuente web). Cada etiqueta es un sprite anclado a su coordenada;
 * el motor decide visibilidad según zoom, cara visible y solapamiento.
 * Sin Three en los tipos puros de decisión: las reglas son funciones separadas.
 *
 * Corrección de etiquetas (misión correctiva): la selección usa cajas en
 * píxeles de pantalla (no un solo punto), desplaza poco una etiqueta cuando
 * choca, respeta el borde de la pantalla y da estabilidad temporal a las
 * etiquetas ya mostradas para evitar parpadeos en el limbo. La selección de
 * un país solo sube su prioridad: no salta las reglas de distancia, de cara
 * visible ni de solape, y nunca tapa al resto de forma permanente.
 *
 * Prioridad al acercar: con la cámara cerca, la cuota se reserva primero para
 * lo cercano al centro de la pantalla (facing alto). Si solo mandara el rango,
 * los países grandes del limbo ocuparían la cuota y un territorio pequeño
 * centrado (p. ej. República Dominicana, rango 5) quedaría fuera aunque el
 * usuario mire justo hacia él: ese era el residuo del Problema A.
 */

export interface LabelCandidate {
  id: string;
  text: string;
  fullText: string;
  /** Código ISO cuando existe (países). */
  iso: string | null;
  lat: number;
  lng: number;
  /**
   * Distancia máxima de cámara a la que la etiqueta es legible (nombre
   * histórico `minDistance`: el motor la usa como techo, no como suelo).
   */
  minDistance: number;
  /** Prioridad: menor = más importante (labelrank). */
  rank: number;
  kind: 'country' | 'geo-line' | 'pole';
}

/** Distancia máxima de cámara a la que una etiqueta es legible, por rango. */
export function labelMaxDistance(rank: number): number {
  // rank 0-2: grandes; 3-5: medianos (incluye República Dominicana, rango 5);
  // 6: pequeños; 7+: microterritorios, solo al acercar.
  if (rank <= 2) return 4.4;
  if (rank <= 5) return 4.4;
  if (rank === 6) return 3.2;
  return 2.4;
}

/** Candidatas de países desde la fuente (con ancla LABEL_X/LABEL_Y). */
export function countryLabelCandidates(set: CountrySet): LabelCandidate[] {
  return set.features.map((f) => ({
    id: f.iso ?? f.nameEs,
    text: shortLabel(f.nameEs),
    fullText: f.nameEs,
    iso: f.iso,
    lat: f.labelLat,
    lng: f.labelLng,
    minDistance: labelMaxDistance(f.labelRank),
    rank: f.labelRank,
    kind: 'country' as const,
  }));
}

/** Candidatas de líneas principales y polos. */
export function referenceLabelCandidates(): LabelCandidate[] {
  const lines: LabelCandidate[] = GEO_LINES.map((def) => ({
    id: `line-${def.id}`,
    text: def.name,
    fullText: `${def.name} · ${def.valueLabel}`,
    iso: null,
    lat: def.kind === 'parallel' ? def.value : def.labelLat,
    lng: def.kind === 'parallel' ? def.labelLng : def.value,
    minDistance: 4.4,
    rank: 0,
    kind: 'geo-line' as const,
  }));
  const poles: LabelCandidate[] = [
    { id: NORTH_POLE.id, text: NORTH_POLE.name, fullText: NORTH_POLE.name, iso: null, lat: 90, lng: 0, minDistance: 4.4, rank: 0, kind: 'pole' as const },
    { id: SOUTH_POLE.id, text: SOUTH_POLE.name, fullText: SOUTH_POLE.name, iso: null, lat: -90, lng: 0, minDistance: 4.4, rank: 0, kind: 'pole' as const },
  ];
  return [...lines, ...poles];
}

export interface ScreenPoint {
  x: number;
  y: number;
}

/** Tamaño estimado en píxeles CSS de la caja de una etiqueta (para el reparto).
 * Se ajusta al tamaño tipográfico real: la caja del reparto debe parecerse a la
 * caja pintada o las etiquetas se separan de más (huecos) o se pisan.
 */
export function estimateLabelSize(text: string, fontPx = 16): { width: number; height: number } {
  return {
    width: Math.round(text.length * fontPx * 0.5) + 28,
    height: Math.round(fontPx * 1.35) + 10,
  };
}

/**
 * Tamaño tipográfico de las etiquetas según el espacio real del globo.
 * En pantallas grandes el globo ocupa más píxeles y el nombre debe crecer con
 * él; al acercar la cámara no se agranda sin límite para no tapar el planeta.
 */
export function labelFontPx(
  viewport: { width: number; height: number },
  cameraDistance: number
): number {
  const byHeight = viewport.height / 40;
  const base = Math.round(Math.min(19, Math.max(14, byHeight)));
  const zoom = Math.min(1, Math.max(0.9, cameraDistance / 3.1));
  return Math.round(base * zoom);
}

export interface LabelPlacement {
  candidate: LabelCandidate;
  /** Desplazamiento en píxeles desde el ancla geográfica (0 si no hizo falta). */
  offsetPx: ScreenPoint;
  /** Centro final en pantalla, ya limitado al interior de la pantalla. */
  centerPx: ScreenPoint;
  /** Fase 1: true si es la etiqueta priorizada por selección. */
  selected?: boolean;
}

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const BOX_PAD_PX = 6;
/** Cara visible mínima para una etiqueta nueva; la ya mostrada exige menos. */
const FACING_NEW = 0.3;
const FACING_STICKY = 0.2;
/** Desplazamiento máximo tolerable: la etiqueta sigue identificando su territorio. */
const MAX_OFFSET_X = 96;
const MAX_OFFSET_Y = 68;

function boxesOverlap(a: Box, b: Box): boolean {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

function offsetLadder(w: number, h: number): ScreenPoint[] {
  const vx = h + 10;
  const hx = w / 2 + 12;
  const raw: ScreenPoint[] = [
    { x: 0, y: 0 },
    { x: 0, y: -vx },
    { x: 0, y: vx },
    { x: -hx, y: 0 },
    { x: hx, y: 0 },
    { x: -hx, y: -vx },
    { x: hx, y: -vx },
    { x: -hx, y: vx },
    { x: hx, y: vx },
    { x: 0, y: -2 * vx },
    { x: 0, y: 2 * vx },
    { x: -w - 14, y: 0 },
    { x: w + 14, y: 0 },
    { x: -hx, y: -2 * vx },
    { x: hx, y: -2 * vx },
    { x: -hx, y: 2 * vx },
    { x: hx, y: 2 * vx },
  ];
  return raw.filter((o) => Math.abs(o.x) <= MAX_OFFSET_X && Math.abs(o.y) <= MAX_OFFSET_Y);
}

/**
 * Decide qué etiquetas se muestran y dónde: cara visible, distancia legible,
 * reparto por cajas sin solape (con desplazamientos pequeños), prioridad por
 * rango y por cara visible (el centro del disco manda sobre el limbo), y
 * estabilidad: las etiquetas del fotograma anterior conservan su sitio salvo
 * que otra de mayor prioridad necesite el hueco.
 *
 * Topes: países ≤ `maxCountryLabels`; referencias ≤ `maxTotalLabels`. El
 * país seleccionado solo sube de prioridad; sigue necesitando cara visible,
 * sitio libre y caja dentro de la pantalla.
 */
export function selectVisibleLabels(
  candidates: readonly LabelCandidate[],
  opts: {
    cameraDistance: number;
    /** Dirección de cámara unitaria del planeta (hacia el observador). */
    viewDir: { x: number; y: number; z: number };
    /** Proyección a pantalla en píxeles CSS (para el reparto). */
    project: (lat: number, lng: number) => ScreenPoint | null;
    viewport: { width: number; height: number };
    /** Techo de etiquetas de referencia (líneas y polos). */
    maxTotalLabels: number;
    /** Techo de nombres de países simultáneos (igualdad por perfil). */
    maxCountryLabels: number;
    /** Id de la candidata seleccionada, si la hay (sube su prioridad). */
    selectedId?: string | null;
    /** Ids mostrados en el fotograma anterior (estabilidad anti-parpadeo). */
    previousIds?: ReadonlySet<string>;
    /**
     * Cajas ya ocupadas en pantalla (Fase 1: las ventanas circulares de
     * vídeo). Una caja de etiqueta que cruce una ventana se desplaza según
     * la escalera de desplazamiento; si no hay hueco libre cerca, se omite
     * en vez de tapar la ventana. Las ventanas nunca se mueven por esto.
     */
    obstacleBoxes?: readonly { x0: number; y0: number; x1: number; y1: number }[];
    /**
     * Margen (px) alrededor de cada obstáculo. Por defecto 8.
     */
    obstaclePaddingPx?: number;
    /** Tamaño tipográfico usado para estimar las cajas. Por defecto 16 px. */
    fontPx?: number;
    /**
     * Escala de la distancia de encaje del planeta (H-02). En vertical el
     * encuadre aleja la cámara para que el disco quepa a lo ancho (hasta
     * ~4,67 en 390×844). Sin esta escala, `minDistance` (4,4 como máximo)
     * quedaría por debajo de la cámara canónica y ningún nombre de país
     * sería elegible en móvil. Se compara la distancia normalizada, no la
     * absoluta: 1 = encuadre de escritorio.
     */
    distanceScale?: number;
  }
): LabelPlacement[] {
  const { width: vw, height: vh } = opts.viewport;
  const scale = opts.distanceScale && opts.distanceScale > 0 ? opts.distanceScale : 1;
  const effectiveDistance = opts.cameraDistance / scale;
  const enriched = candidates.map((c) => {
    const p = latLngToVec3(c.lat, c.lng, 1);
    const facing = p.x * opts.viewDir.x + p.y * opts.viewDir.y + p.z * opts.viewDir.z;
    const group = c.id === opts.selectedId ? 0 : opts.previousIds?.has(c.id) ? 1 : 2;
    return { c, facing, group };
  });
  const eligible = enriched.filter(({ c, facing, group }) => {
    const isSelected = group === 0;
    if (facing < (group === 1 ? FACING_STICKY : FACING_NEW)) return false;
    if (!isSelected && effectiveDistance > c.minDistance) return false;
    return true;
  });
  const centerBoost = opts.cameraDistance < 2.2 ? 1 : 0;
  eligible.sort(
    (a, b) =>
      a.group - b.group ||
      centerBoost * (Math.sign(b.facing - a.facing) || 0) +
        (1 - centerBoost) * (a.c.rank - b.c.rank) ||
      a.c.rank - b.c.rank ||
      b.facing - a.facing ||
      a.c.text.length - b.c.text.length
  );

  const placements: LabelPlacement[] = [];
  const boxes: Box[] = [];
  let countryCount = 0;
  let refCount = 0;

  for (const { c } of eligible) {
    const isCountry = c.kind === 'country';
    if (isCountry && countryCount >= opts.maxCountryLabels) continue;
    if (!isCountry && refCount >= opts.maxTotalLabels) continue;
    const sp = opts.project(c.lat, c.lng);
    if (!sp) continue;
    const { width: w, height: h } = estimateLabelSize(c.text, opts.fontPx ?? 16);
    if (w > vw - 8 || h > vh - 8) continue;
    // Centro inicial: el ancla SIEMPRE dentro de la pantalla. Si el ancla
    // geográfica cae fuera (territorio en el borde visible, p. ej. RD en el
    // limbo inferior), la etiqueta se omite en vez de anclarse al borde y
    // desplazarse 200+ px: perdería toda relación con su territorio.
    if (sp.x < 2 || sp.y < 2 || sp.x > vw - 2 || sp.y > vh - 2) continue;
    const baseX = Math.min(Math.max(sp.x, w / 2 + 4), vw - w / 2 - 4);
    const baseY = Math.min(Math.max(sp.y, h / 2 + 4), vh - h / 2 - 4);
    let placed: LabelPlacement | null = null;
    for (const off of offsetLadder(w, h)) {
      const cx = baseX + off.x;
      const cy = baseY + off.y;
      // El desplazamiento real (desde el ancla) nunca supera el límite,
      // ni siquiera por el ajuste al borde de pantalla.
      if (Math.abs(cx - sp.x) > MAX_OFFSET_X || Math.abs(cy - sp.y) > MAX_OFFSET_Y) continue;
      if (cx - w / 2 < 2 || cy - h / 2 < 2 || cx + w / 2 > vw - 2 || cy + h / 2 > vh - 2) continue;
      const box: Box = {
        x0: cx - w / 2 - BOX_PAD_PX,
        y0: cy - h / 2 - BOX_PAD_PX,
        x1: cx + w / 2 + BOX_PAD_PX,
        y1: cy + h / 2 + BOX_PAD_PX,
      };
      if (boxes.some((b) => boxesOverlap(box, b))) continue;
      const obstacles = opts.obstacleBoxes ?? [];
      const pad = opts.obstaclePaddingPx ?? 8;
      if (
        obstacles.some(
          (o) =>
            box.x0 < o.x1 + pad && box.x1 > o.x0 - pad && box.y0 < o.y1 + pad && box.y1 > o.y0 - pad
        )
      ) {
        continue;
      }
      boxes.push(box);
      placed = {
        candidate: c,
        offsetPx: { x: cx - sp.x, y: cy - sp.y },
        centerPx: { x: cx, y: cy },
        selected: c.id === opts.selectedId,
      };
      break;
    }
    if (!placed) continue;
    placements.push(placed);
    if (isCountry) countryCount++;
    else refCount++;
  }
  return placements;
}

/**
 * Genera el texture/canvas de una etiqueta. Se mantiene en el motor (DOM canvas);
 * las reglas de decisión de arriba no dependen de él.
 */
export function makeLabelCanvas(text: string, opts: { fontPx?: number; fg?: string } = {}): HTMLCanvasElement {
  const fontPx = opts.fontPx ?? 44;
  const font = `600 ${fontPx}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  const fg = opts.fg ?? 'rgba(255,250,240,0.96)';
  const padX = 22;
  const padY = 14;
  const measurer = document.createElement('canvas').getContext('2d');
  if (!measurer) throw new Error('sin contexto 2d');
  measurer.font = font;
  const textW = Math.ceil(measurer.measureText(text).width);
  const canvas = document.createElement('canvas');
  canvas.width = textW + padX * 2;
  canvas.height = fontPx + padY * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('sin contexto 2d');
  // Fondo oscuro semitransparente con borde fino: legible día y noche.
  ctx.fillStyle = 'rgba(6,10,18,0.55)';
  ctx.beginPath();
  ctx.roundRect(1, 1, canvas.width - 2, canvas.height - 2, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = font;
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, padX, canvas.height / 2 + 1);
  return canvas;
}
