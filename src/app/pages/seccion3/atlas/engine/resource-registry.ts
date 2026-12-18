/**
 * Registro de recursos GPU del motor (contrato §5).
 * Todo lo que se crea con `dispose()` se registra aquí antes de usarse,
 * para que `disposeAll()` no deje nada huérfano.
 */

export interface Disposable {
  dispose(): void;
}

export class ResourceRegistry {
  private items: Disposable[] = [];

  /** Registra el recurso y lo devuelve para usarlo. */
  track<T extends Disposable>(resource: T): T {
    this.items.push(resource);
    return resource;
  }

  get size(): number {
    return this.items.length;
  }

  /** Libera en orden inverso; un fallo no impide liberar el resto. */
  disposeAll(): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      try {
        this.items[i].dispose();
      } catch {
        /* un recurso roto no bloquea el resto */
      }
    }
    this.items = [];
  }
}
