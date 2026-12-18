import { describe, expect, it } from 'vitest';
import {
  countryLabelCandidates,
  estimateLabelSize,
  labelMaxDistance,
  referenceLabelCandidates,
  selectVisibleLabels,
  type LabelCandidate,
} from './geo-labels';
import type { CountrySet } from './geo-data';

const SET: CountrySet = {
  source: 'test',
  points: 8,
  features: [
    {
      nameEs: 'República Dominicana',
      name: 'Dominican Rep.',
      iso: 'DOM',
      labelLng: -70.654,
      labelLat: 19.104,
      labelRank: 5,
      scaleRank: 0,
      polygons: [
        [
          [-71.8, 19.9],
          [-68.7, 18.5],
          [-69.9, 18.4],
          [-71.8, 19.9],
        ],
      ],
    },
    {
      nameEs: 'Francia',
      name: 'France',
      iso: 'FRA',
      labelLng: 2.3,
      labelLat: 46.8,
      labelRank: 1,
      scaleRank: 0,
      polygons: [
        [
          [-5, 43],
          [8, 43],
          [8, 51],
          [-5, 51],
          [-5, 43],
        ],
      ],
    },
  ],
};

function cand(id: string, lat: number, lng: number, rank: number, minDistance = 4.4): LabelCandidate {
  return { id, text: id, fullText: id, iso: null, lat, lng, minDistance, rank, kind: 'country' };
}

const VIEW = { width: 900, height: 600 };

describe('candidatas de etiqueta (Misión 10.2 §4)', () => {
  it('conserva nombre en español, ISO y ancla de la fuente', () => {
    const c = countryLabelCandidates(SET);
    const rd = c.find((x) => x.iso === 'DOM');
    expect(rd?.fullText).toBe('República Dominicana');
    expect(rd?.text).toBe('Rep. Dominicana');
    expect(rd?.lat).toBeCloseTo(19.104);
    expect(rd?.lng).toBeCloseTo(-70.654);
    expect(rd?.minDistance).toBeGreaterThanOrEqual(3.1);
  });

  it('incluye las líneas principales y los polos con su valor', () => {
    const refs = referenceLabelCandidates();
    const ids = refs.map((r) => r.id);
    expect(ids).toContain('line-equator');
    expect(ids).toContain('line-greenwich');
    expect(ids).toContain('line-antimeridian');
    expect(ids).toContain('north-pole');
    expect(ids).toContain('south-pole');
    const eq = refs.find((r) => r.id === 'line-equator');
    expect(eq?.fullText).toContain('0°');
    expect(eq?.lat).toBe(0);
  });

  it('asigna distancia máxima legible por rango sin inventar coordenadas', () => {
    expect(labelMaxDistance(0)).toBeGreaterThan(labelMaxDistance(6));
    expect(labelMaxDistance(5)).toBeGreaterThanOrEqual(3.1);
  });

  it('estima el tamaño de caja en píxeles para el reparto', () => {
    const s = estimateLabelSize('Rep. Dominicana');
    expect(s.width).toBeGreaterThan(80);
    expect(s.height).toBeGreaterThanOrEqual(20);
  });
});

describe('selección visible: zoom, cara, solape y estabilidad', () => {
  const viewDir = { x: 0, y: 0, z: 1 };
  const project = (lat: number, lng: number) => ({ x: lng * 3 + 450, y: 300 - lat * 3 });

  it('oculta las etiquetas de la cara posterior', () => {
    const back = cand('back', 0, 180, 0);
    const front = cand('front', 10, 10, 0);
    const out = selectVisibleLabels([back, front], {
      cameraDistance: 3,
      viewDir,
      project,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 10,
    });
    expect(out.map((p) => p.candidate.id)).toEqual(['front']);
  });

  it('un microterritorio (rango 7) solo aparece al acercar, sin seleccionar nada', () => {
    const small = cand('small', 10, 10, 7, labelMaxDistance(7));
    const far = selectVisibleLabels([small], {
      cameraDistance: 3.1,
      viewDir,
      project,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 10,
    });
    expect(far).toEqual([]);
    const near = selectVisibleLabels([small], {
      cameraDistance: 1.8,
      viewDir,
      project,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 10,
    });
    expect(near.map((p) => p.candidate.id)).toEqual(['small']);
  });

  it('evita solapamientos desplazando poco y respeta el máximo de países', () => {
    const a = cand('aaaaaaaaaaaa', 10, 10, 0);
    const b = cand('bbbbbbbbbbbb', 11, 11, 1);
    const c = cand('c', -20, -30, 2);
    const out = selectVisibleLabels([a, b, c], {
      cameraDistance: 3,
      viewDir,
      project,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 2,
    });
    expect(out.filter((p) => p.candidate.kind === 'country').length).toBeLessThanOrEqual(2);
    expect(out.find((p) => p.candidate.id === 'aaaaaaaaaaaa')).toBeTruthy();
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const dx = Math.abs(out[i].centerPx.x - out[j].centerPx.x);
        const dy = Math.abs(out[i].centerPx.y - out[j].centerPx.y);
        expect(dx > 0 || dy > 18).toBe(true);
      }
    }
    for (const p of out) {
      expect(Math.abs(p.offsetPx.x)).toBeLessThanOrEqual(96);
      expect(Math.abs(p.offsetPx.y)).toBeLessThanOrEqual(68);
    }
  });

  it('la selección prioriza sin tapar al resto ni saltar la cara visible', () => {
    const sel = cand('selected', 10, 10, 6, 2.0);
    const other = cand('other', 11.5, 11.5, 3);
    const back = cand('backsel', 0, 180, 1);
    const out = selectVisibleLabels([other, sel, back], {
      cameraDistance: 3.5,
      viewDir,
      project,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 10,
      selectedId: 'selected',
    });
    const ids = out.map((p) => p.candidate.id);
    expect(ids).toContain('selected');
    expect(ids).toContain('other');
    expect(ids).not.toContain('backsel');
    const pSel = out.find((p) => p.candidate.id === 'selected')!;
    const pOther = out.find((p) => p.candidate.id === 'other')!;
    expect(Math.hypot(pSel.centerPx.x - pOther.centerPx.x, pSel.centerPx.y - pOther.centerPx.y)).toBeGreaterThan(20);
  });

  it('da estabilidad a las ya mostradas: no parpadean en el limbo', () => {
    const limb = cand('limb', 0, 78, 6, 4.4);
    const fresh = selectVisibleLabels([limb], {
      cameraDistance: 3,
      viewDir,
      project,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 10,
    });
    expect(fresh).toEqual([]);
    const sticky = selectVisibleLabels([limb], {
      cameraDistance: 3,
      viewDir,
      project,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 10,
      previousIds: new Set(['limb']),
    });
    expect(sticky.map((p) => p.candidate.id)).toEqual(['limb']);
  });

  it('al acercar, un territorio pequeño centrado gana a países grandes del limbo', () => {
    const centered = cand('DOM', 0, 0, 5, 4.4);
    const limb1 = cand('biglimb1', 0, 70, 0, 4.4);
    const limb2 = cand('biglimb2', 0, -70, 1, 4.4);
    const out = selectVisibleLabels([limb1, limb2, centered], {
      cameraDistance: 1.3,
      viewDir,
      project,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 1,
    });
    expect(out.map((p) => p.candidate.id)).toEqual(['DOM']);
  });

  it('evita las ventanas de vídeo: desplaza la etiqueta o la omite sin mover la ventana', () => {
    // La ventana ocupa el centro de la pantalla (450,300) con radio 90 px.
    const obstacle = [{ x0: 450 - 90, y0: 300 - 90, x1: 450 + 90, y1: 300 + 90 }];
    const blocked = cand('blocked', 0, 0, 0);
    const free = cand('free', -40, -60, 0);
    const out = selectVisibleLabels([blocked, free], {
      cameraDistance: 3,
      viewDir,
      project,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 10,
      obstacleBoxes: obstacle,
      obstaclePaddingPx: 8,
    });
    const ids = out.map((p) => p.candidate.id);
    expect(ids).toContain('free');
    const blockedOut = out.find((p) => p.candidate.id === 'blocked');
    if (blockedOut) {
      const size = estimateLabelSize('blocked');
      const box = {
        x0: blockedOut.centerPx.x - size.width / 2,
        y0: blockedOut.centerPx.y - size.height / 2,
        x1: blockedOut.centerPx.x + size.width / 2,
        y1: blockedOut.centerPx.y + size.height / 2,
      };
      const hit =
        box.x0 < obstacle[0].x1 + 8 && box.x1 > obstacle[0].x0 - 8 &&
        box.y0 < obstacle[0].y1 + 8 && box.y1 > obstacle[0].y0 - 8;
      expect(hit).toBe(false);
      // Sigue cerca de su territorio: el desplazamiento no se dispara.
      expect(Math.abs(blockedOut.offsetPx.x)).toBeLessThanOrEqual(96);
      expect(Math.abs(blockedOut.offsetPx.y)).toBeLessThanOrEqual(68);
    }
  });

  it('mantiene el centro dentro de la pantalla (nunca fuera del borde)', () => {
    const edge = cand('edge', 0, 0, 0);
    const projectEdge = () => ({ x: 895, y: 595 });
    const out = selectVisibleLabels([edge], {
      cameraDistance: 3,
      viewDir,
      project: projectEdge,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 10,
    });
    if (out.length) {
      const s = estimateLabelSize('edge');
      expect(out[0].centerPx.x + s.width / 2).toBeLessThanOrEqual(VIEW.width - 2);
      expect(out[0].centerPx.y + s.height / 2).toBeLessThanOrEqual(VIEW.height - 2);
    }
  });

  it('mantiene los nombres en vertical con el encuadre alejado (H-02)', () => {
    // En 390×844 el encaje del planeta deja la cámara a 4,675 y los umbrales
    // de lectura están calibrados a 2,6. Sin escala, ningún país es elegible.
    const country = cand('DO', 5, 5, 5, 4.4);
    const sinEscala = selectVisibleLabels([country], {
      cameraDistance: 4.675,
      viewDir,
      project,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 10,
    });
    expect(sinEscala).toEqual([]);

    const conEscala = selectVisibleLabels([country], {
      cameraDistance: 4.675,
      viewDir,
      project,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 10,
      distanceScale: 4.675 / 2.6,
    });
    expect(conEscala.map((p) => p.candidate.id)).toEqual(['DO']);

    // La escala no adelanta el zoom: un microterritorio sigue necesitando
    // acercarse hasta su propio umbral normalizado.
    const small = cand('small', 5, 5, 7, 2.4);
    const atCanonical = selectVisibleLabels([small], {
      cameraDistance: 4.675,
      viewDir,
      project,
      viewport: VIEW,
      maxTotalLabels: 10,
      maxCountryLabels: 10,
      distanceScale: 4.675 / 2.6,
    });
    expect(atCanonical).toEqual([]);
  });
});
