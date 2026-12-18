import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { latLngToVec3 } from '../core/geo';
import {
  GEO_LINES,
  geoLineLabelAnchor,
  gridMeridians,
  gridParallels,
  sampleGeoLine,
  sampleMeridian,
  sampleParallel,
  NORTH_POLE,
  SOUTH_POLE,
  type GeoLineId,
} from '../core/geo-lines';
import type { CountrySet } from './geo-data';
import { ringToVec3 } from './geo-data';
import type { ResourceRegistry } from './resource-registry';

export const BORDER_RADIUS = 1.008;
export const GRID_RADIUS = 1.006;
export const SELECTED_RADIUS = 1.009;
export const POLE_MARKER_RADIUS = 1.02;

export type GeoLineKey = 'equator' | 'tropics' | 'polarCircles' | 'greenwich' | 'antimeridian';

const LINE_IDS: Record<GeoLineKey, GeoLineId[]> = {
  equator: ['equator'],
  tropics: ['cancer', 'capricorn'],
  polarCircles: ['arctic', 'antarctic'],
  greenwich: ['greenwich'],
  antimeridian: ['antimeridian'],
};

export interface GeoLayers {
  group: Group;
  borders: LineSegments | null;
  /** Nombre del país seleccionado actualmente (para reconstruir su relieve). */
  selectedBorders: LineSegments | null;
  lineGroups: Partial<Record<GeoLineId, Group>>;
  gridGroup: Group | null;
  polesGroup: Group | null;
  /** Materiales por nombre para cambiar opacidad sin reconstruir. */
  materials: Map<string, LineBasicMaterial | MeshBasicMaterial>;
}

function polylineGeometry(pts: { x: number; y: number; z: number }[]): BufferGeometry {
  const pos = new Float32Array(pts.length * 3);
  pts.forEach((p, i) => {
    pos[i * 3] = p.x;
    pos[i * 3 + 1] = p.y;
    pos[i * 3 + 2] = p.z;
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  return g;
}

function segmentsFromPolylines(polylines: { x: number; y: number; z: number }[][]): BufferGeometry {
  const coords: number[] = [];
  for (const line of polylines) {
    for (let i = 1; i < line.length; i++) {
      coords.push(line[i - 1].x, line[i - 1].y, line[i - 1].z, line[i].x, line[i].y, line[i].z);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(coords), 3));
  return g;
}

function lineMaterial(
  registry: ResourceRegistry,
  name: string,
  color: number,
  opacity: number
): LineBasicMaterial {
  const m = new LineBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    depthTest: true,
  });
  m.name = name;
  return registry.track(m);
}

/** Construye todas las líneas de frontera en una sola geometría por capa. */
export function createBorderSegments(
  registry: ResourceRegistry,
  set: CountrySet,
  radius = BORDER_RADIUS,
  opacity = 0.8,
  color = 0xeaf2fb
): LineSegments {
  const polylines: { x: number; y: number; z: number }[][] = [];
  for (const f of set.features) {
    for (const ring of f.polygons) polylines.push(ringToVec3(ring, radius));
  }
  const geo = registry.track(segmentsFromPolylines(polylines));
  const mat = lineMaterial(registry, 'atlas-borders', color, opacity);
  const lines = registry.track(new LineSegments(geo, mat));
  lines.name = 'atlas-borders';
  lines.renderOrder = 3;
  return lines;
}

/** Resalte del país seleccionado: sus anillos con color cálido y más opacidad. */
export function createSelectedBorder(
  registry: ResourceRegistry,
  set: CountrySet,
  isoOrName: string
): LineSegments | null {
  const feature = set.features.find((f) => f.iso === isoOrName || f.nameEs === isoOrName);
  if (!feature) return null;
  const polylines = feature.polygons.map((ring) => ringToVec3(ring, SELECTED_RADIUS));
  const geo = registry.track(segmentsFromPolylines(polylines));
  const mat = lineMaterial(registry, 'atlas-selected-border', 0xff8c42, 0.95);
  const lines = registry.track(new LineSegments(geo, mat));
  lines.name = 'atlas-selected-border';
  lines.renderOrder = 4;
  return lines;
}

/** Una línea principal (visible con nombre en las etiquetas de línea). */
export function createGeoLine(
  registry: ResourceRegistry,
  id: GeoLineId,
  opts: { color?: number; opacity?: number; radius?: number; segments?: number } = {}
): Group {
  const def = GEO_LINES.find((l) => l.id === id) ?? GEO_LINES[0];
  const radius = opts.radius ?? GRID_RADIUS + 0.002;
  const pts = sampleGeoLine(def, radius, opts.segments ?? 220);
  const geo = registry.track(polylineGeometry(pts));
  const mat = lineMaterial(registry, `atlas-line-${id}`, opts.color ?? 0x9fd4ff, opts.opacity ?? 0.75);
  const line = registry.track(new Line(geo, mat));
  line.name = `atlas-line-${id}`;
  line.renderOrder = 3;
  const group = registry.track(new Group());
  group.name = `atlas-line-group-${id}`;
  group.add(line);
  return group;
}

/** Grilla adicional: todos los meridianos/paralelos en dos geometrías segmentadas. */
export function createGridLayer(
  registry: ResourceRegistry,
  stepDeg: number,
  opacity = 0.28
): Group {
  const group = registry.track(new Group());
  group.name = 'atlas-grid';
  const polylines: { x: number; y: number; z: number }[][] = [];
  for (const lng of gridMeridians(stepDeg)) polylines.push(sampleMeridian(lng, GRID_RADIUS, 90));
  for (const lat of gridParallels(stepDeg)) polylines.push(sampleParallel(lat, GRID_RADIUS, 140));
  const geo = registry.track(segmentsFromPolylines(polylines));
  const mat = lineMaterial(registry, 'atlas-grid', 0x7fb2d9, opacity);
  const lines = registry.track(new LineSegments(geo, mat));
  lines.name = 'atlas-grid-lines';
  lines.renderOrder = 2;
  group.add(lines);
  return group;
}

/** Marcadores de polo: punto pequeño + anillo, siempre sobre la esfera. */
export function createPoleMarkers(registry: ResourceRegistry): Group {
  const group = registry.track(new Group());
  group.name = 'atlas-poles';
  const mat = registry.track(
    new MeshBasicMaterial({ color: 0xfff2d9, transparent: true, opacity: 0.95, depthWrite: false })
  );
  mat.name = 'atlas-pole-marker';
  for (const pole of [NORTH_POLE, SOUTH_POLE]) {
    const pos = latLngToVec3(pole.lat, pole.lng, POLE_MARKER_RADIUS);
    const sphere = registry.track(new Mesh(new SphereGeometry(0.012, 12, 8), mat));
    sphere.position.set(pos.x, pos.y, pos.z);
    sphere.name = pole.id === 'north-pole' ? 'atlas-north-pole' : 'atlas-south-pole';
    sphere.renderOrder = 4;
    group.add(sphere);
  }
  return group;
}

/**
 * Construye el conjunto geográfico completo. Las fronteras llegan aparte
 * (carga diferida); las líneas principales y polos nacen con la escena.
 */
export function buildGeoLayers(
  registry: ResourceRegistry,
  opts: {
    borders?: CountrySet | null;
    borderOpacity?: number;
    lineRadius?: number;
  } = {}
): GeoLayers {
  const group = registry.track(new Group());
  group.name = 'atlas-geo';

  const materials = new Map<string, LineBasicMaterial | MeshBasicMaterial>();

  const lineGroups: Partial<Record<GeoLineId, Group>> = {};
  for (const def of GEO_LINES) {
    const g = createGeoLine(registry, def.id, {
      color: def.id === 'equator' ? 0xffb36b : 0x9fd4ff,
      opacity: def.id === 'equator' ? 0.9 : 0.7,
      radius: opts.lineRadius ?? GRID_RADIUS + 0.002,
    });
    lineGroups[def.id] = g;
    group.add(g);
  }

  const polesGroup = createPoleMarkers(registry);
  group.add(polesGroup);

  let borders: LineSegments | null = null;
  if (opts.borders) {
    borders = createBorderSegments(registry, opts.borders, BORDER_RADIUS, opts.borderOpacity ?? 0.8);
    group.add(borders);
  }

  return { group, borders, selectedBorders: null, lineGroups, gridGroup: null, polesGroup, materials };
}

/** Qué líneas principales deben verse según el estado (las cinco claves). */
export function visibleGeoLineIds(state: {
  lines: boolean;
  equator: boolean;
  tropics: boolean;
  polarCircles: boolean;
  greenwich: boolean;
  antimeridian: boolean;
}): GeoLineId[] {
  if (!state.lines) return [];
  const out: GeoLineId[] = [];
  (Object.keys(LINE_IDS) as GeoLineKey[]).forEach((key) => {
    if (state[key]) out.push(...LINE_IDS[key]);
  });
  return out;
}

/** Aplica visibilidad/opacidad a las capas ya construidas (sin reconstruir). */
export function applyGeoVisibility(
  layers: GeoLayers,
  state: {
    borders: boolean;
    lines: boolean;
    equator: boolean;
    tropics: boolean;
    polarCircles: boolean;
    greenwich: boolean;
    antimeridian: boolean;
    poles: boolean;
    grid: boolean;
  }
): void {
  if (layers.borders) layers.borders.visible = state.borders;
  layers.group.traverse((obj: Object3D) => {
    if (obj.name.startsWith('atlas-line-group-')) {
      const id = obj.name.replace('atlas-line-group-', '') as GeoLineId;
      const shouldShow = visibleGeoLineIds(state).includes(id);
      obj.visible = shouldShow;
    }
  });
  if (layers.polesGroup) layers.polesGroup.visible = state.poles;
  if (layers.gridGroup) layers.gridGroup.visible = state.grid;
}

/** Ancla 3D de la etiqueta de una línea principal. */
export function lineLabelPosition(id: GeoLineId, radius = 1.03): Vector3 {
  const def = GEO_LINES.find((l) => l.id === id) ?? GEO_LINES[0];
  const p = geoLineLabelAnchor(def, radius);
  return new Vector3(p.x, p.y, p.z);
}
