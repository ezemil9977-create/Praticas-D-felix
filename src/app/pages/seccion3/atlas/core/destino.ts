/**
 * Tipos del núcleo puro de Atlas (Fase 1). Solo definiciones: sin lógica,
 * sin Angular, sin Three y sin DOM. Fuente: CONTRATOS_DE_INTEGRACION_DEFINITIVOS.md §1.
 */

export type LightPhase = 'night' | 'blue-hour' | 'sunrise' | 'golden-hour' | 'day' | 'sunset';

export interface Destino {
  id: number; // 1..50, único (DEC-006)
  region: string;
  nombre: string;
  punto: string;
  pais: string;
  lat: number; // −90..90
  lon: number; // −180..180
  tz: string; // IANA por destino (D-15/DEC-029)
  altitudM: number;
  descripcion: string;
  fuente: string;
}

export interface SolarState {
  altitudeDeg: number; // elevación solar real
  azimuthDeg: number;
  sunDir: { x: number; y: number; z: number }; // mismos ejes que el globo (geo.ts)
  phase: LightPhase;
}

export interface MediaKinds {
  loopUrl?: string; // MP4 ≤720p sin audio (D-07)
  immersiveUrl?: string; // HLS ≤1080p (D-07)
  posterUrl?: string;
  durationS?: number;
}
