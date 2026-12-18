/**
 * Máquina de estados de la experiencia inmersiva (misión cinematográfica §6).
 *
 * Estados: IDLE (exploración) → FOCUSING (acercamiento de cámara) →
 * OPENING (expansión de la ventana) → IMMERSIVE (reproducción) →
 * CLOSING (regreso) → IDLE. ERROR es recuperable desde cualquier estado
 * con vídeo.
 *
 * Reglas: una sola transición activa; un `open` nuevo reemplaza al anterior
 * (incrementa el token) y ningún cierre tardío puede tocar una inmersión
 * nueva. El token lo consume también `VideoImmersiveHost`.
 *
 * Solo tipos y lógica pura: sin DOM, sin motor, sin bucles.
 */

export type ImmersivePhase =
  | 'idle'
  | 'focusing'
  | 'opening'
  | 'immersive'
  | 'closing'
  | 'error';

export interface ImmersiveSnapshot {
  phase: ImmersivePhase;
  destinoId: number | null;
  /** Token de la operación vigente; crece con cada apertura/cierre. */
  token: number;
}

export class ImmersiveMachine {
  private phase: ImmersivePhase = 'idle';
  private destinoId: number | null = null;
  private token = 0;

  snapshot(): ImmersiveSnapshot {
    return { phase: this.phase, destinoId: this.destinoId, token: this.token };
  }

  /** ¿Puede empezar un viaje a este destino? (No si ya está en ese destino.) */
  canOpen(destinoId: number): boolean {
    return !(this.phase === 'immersive' && this.destinoId === destinoId);
  }

  /** Inicia un viaje nuevo; invalida cualquier operación anterior. */
  beginOpen(destinoId: number): number {
    this.token++;
    this.phase = 'focusing';
    this.destinoId = destinoId;
    return this.token;
  }

  /** Pasa de focusing a opening si el token sigue vigente. */
  advanceToOpening(token: number): boolean {
    if (token !== this.token || this.phase !== 'focusing') return false;
    this.phase = 'opening';
    return true;
  }

  /** Entra en reproducción si el token sigue vigente. */
  enterImmersive(token: number): boolean {
    if (token !== this.token) return false;
    if (this.phase !== 'opening' && this.phase !== 'focusing') return false;
    this.phase = 'immersive';
    return true;
  }

  /** Marca error recuperable si el token sigue vigente. */
  enterError(token: number): boolean {
    if (token !== this.token) return false;
    this.phase = 'error';
    return true;
  }

  /** Inicia el cierre; devuelve el token del cierre. */
  beginClose(): number {
    this.token++;
    this.phase = 'closing';
    return this.token;
  }

  /** Termina el cierre si sigue vigente. */
  finishClose(token: number): boolean {
    if (token !== this.token || this.phase !== 'closing') return false;
    this.phase = 'idle';
    this.destinoId = null;
    return true;
  }

  /** Vuelve a IDLE sin animación (destrucción del componente). */
  reset(): void {
    this.token++;
    this.phase = 'idle';
    this.destinoId = null;
  }

  /** ¿Está visible alguna capa inmersiva? (opening/immersive/closing/error) */
  isActive(): boolean {
    return this.phase !== 'idle';
  }
}
