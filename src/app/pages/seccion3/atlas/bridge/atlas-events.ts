/** Eventos del puente Atlas ↔ motor (subconjunto de F2). */
export type AtlasEvent =
  | { type: 'ready' }
  | { type: 'webgl-unavailable' }
  | { type: 'context-lost' }
  | { type: 'context-restored' }
  | { type: 'error'; message: string }
  | { type: 'country-selected'; nameEs: string; iso: string | null }
  | { type: 'country-cleared' }
  /** Fase 2: se entró al nivel país (doble clic o búsqueda/lista). */
  | { type: 'nav-country-entered'; nameEs: string; iso: string | null }
  /** Fase 2: se regresó al nivel mundo. */
  | { type: 'nav-world-entered' }
  /** Una ventana de vídeo del globo quedó visible (o dejó de estarlo). */
  | { type: 'video-preview'; destinoId: number; visible: boolean }
  /** El usuario seleccionó una ventana circular (clic o teclado). */
  | { type: 'video-select'; destinoId: number }
  /** Fase 1: el usuario seleccionó un destino (sin abrir el vídeo). */
  | { type: 'destination-selected'; destinoId: number }
  /** Fase 1: la selección de destino se quitó. */
  | { type: 'destination-cleared' }
  /** La reproducción inmersiva cambió de estado (solo informativo). */
  | { type: 'video-immersive'; destinoId: number | null; state: 'loading' | 'playing' | 'poster' | 'error' | 'idle' }
  /** K-7/H-21: el motor cambió de perfil por reevaluación en caliente. */
  | { type: 'tier-changed'; tier: 'T0' | 'T1' | 'T2' | 'T3' };
