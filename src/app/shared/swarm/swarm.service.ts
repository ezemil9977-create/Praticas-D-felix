import { Injectable, OnDestroy } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

interface CursorItem {
  el: HTMLDivElement;
  trail: HTMLDivElement;
  busy: boolean;
  role: 'explorer' | 'builder' | 'painter' | 'free';
  color: string;
  animToken: number;
}

@Injectable({ providedIn: 'root' })
export class SwarmService implements OnDestroy {
  private cursors: CursorItem[] = [];
  private layer: HTMLElement | null = null;
  private activeLines: HTMLElement[] = [];
  private selBox: HTMLDivElement | null = null;
  private driftTimers: number[] = [];
  private typewriteTimers: Set<number> = new Set();
  /** Timeouts propios; se cancelan en destroy() para no tocar el DOM destruido. */
  private timeouts: Set<number> = new Set();
  private destroyed = false;
  private animSeq = 0;
  private reduced = false;
  /** Motivos de pausa activos (DT-04). Conjunto vacío = enjambre reanudado. */
  private readonly pauseTokens = new Set<string>();
  /** Tweens del movimiento ambiental propio; se cancelan al pausar y se rearman al reanudar. */
  private ambientTweens: ReturnType<typeof gsap.to>[] = [];

  readonly TOTAL = 28;
  readonly COLORS = [
    '#4fc3f7', '#81d4fa', '#b3e5fc',
    '#80cbc4', '#4db6ac', '#26a69a',
    '#ce93d8', '#ba68c8', '#f48fb1',
    '#ffcc02', '#a5d6a7', '#fff176',
    '#ff8a65', '#90caf9', '#80deea',
  ];

  /** setTimeout registrado: se cancela al destruir el servicio. */
  private after(ms: number, cb: () => void): number {
    const id = window.setTimeout(() => {
      this.timeouts.delete(id);
      if (this.destroyed) return;
      cb();
    }, ms);
    this.timeouts.add(id);
    return id;
  }

  private isReduced(): boolean {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /** `true` mientras exista al menos un motivo de pausa activo. */
  get paused(): boolean {
    return this.pauseTokens.size > 0;
  }

  /**
   * Pide una pausa con un motivo identificado (DT-04).
   * Idempotente: repetir el mismo token no altera el estado.
   */
  pause(token: string): void {
    if (!token || this.destroyed) return;
    const wasPaused = this.paused;
    this.pauseTokens.add(token);
    if (wasPaused) return;
    this.freezeAmbient();
  }

  /**
   * Libera un motivo de pausa. Solo reanuda cuando no queda ningún motivo.
   * Un token desconocido o ya liberado no provoca reanudación.
   */
  resume(token: string): void {
    if (!token) return;
    if (!this.pauseTokens.delete(token)) return;
    if (this.paused || this.destroyed) return;
    if (this.layer && this.cursors.length > 0) this.startAmbientDrift();
  }

  /** Registra un tween ambiental y poda los ya terminados. */
  private trackAmbient(tween: ReturnType<typeof gsap.to>): ReturnType<typeof gsap.to> {
    if (this.ambientTweens.length > 128) {
      this.ambientTweens = this.ambientTweens.filter((t) => t.progress() < 1);
    }
    this.ambientTweens.push(tween);
    if (this.paused) tween.pause();
    return tween;
  }

  /** Detiene el movimiento ambiental sin destruir cursores ni capas. */
  private freezeAmbient(): void {
    this.ambientTweens.forEach((t) => t.kill());
    this.ambientTweens = [];
  }

  initCursors(layer: HTMLElement): void {
    if (this.layer === layer && this.cursors.length > 0) {
      return; // idempotente
    }
    this.destroy();
    this.layer = layer;
    this.destroyed = false;
    this.reduced = this.isReduced();
    this.cursors = [];

    for (let i = 0; i < this.TOTAL; i++) {
      const color = this.COLORS[i % this.COLORS.length];
      const el = document.createElement('div');
      el.className = 'sc';
      el.style.cssText = `position:fixed;pointer-events:none;z-index:8500;opacity:0;transform:translate(-50%,-50%);`;
      el.innerHTML = `<svg width="18" height="22" viewBox="0 0 18 22" xmlns="http://www.w3.org/2000/svg"><path d="M1 1l16 8.6-7.3 1.9-3.3 6.9L1 1z" fill="${color}" stroke="rgba(0,0,0,.4)" stroke-width="1"/></svg>`;
      layer.appendChild(el);

      const trail = document.createElement('div');
      trail.style.cssText = `position:fixed;width:4px;height:4px;border-radius:50%;background:${color};opacity:0;pointer-events:none;z-index:8490;transform:translate(-50%,-50%);`;
      layer.appendChild(trail);

      const item: CursorItem = { el, trail, busy: false, role: 'free', color, animToken: 0 };
      this.cursors.push(item);
    }

    gsap.to(this.cursors.map((c) => c.el), {
      opacity: 0.15,
      duration: 0.4,
      stagger: 0.01,
      delay: 0.4,
    });

    if (!this.reduced) {
      this.after(1000, () => this.startAmbientDrift());
      const pulse = window.setInterval(() => {
        if (this.destroyed) {
          window.clearInterval(pulse);
          return;
        }
        if (this.paused) return;
        const free = this.cursors.filter((c) => !c.busy);
        if (free.length === 0) return;
        const pick = free[Math.floor(Math.random() * free.length)];
        gsap.to(pick.el, { scale: 1.35, duration: 0.12, yoyo: true, repeat: 1 });
      }, 600);
      this.driftTimers.push(pulse);
    }
  }

  private startAmbientDrift(): void {
    if (this.destroyed || this.reduced || this.paused) return;
    this.cursors.forEach((cursor) => {
      const drift = () => {
        if (this.destroyed || this.paused || cursor.busy) return;
        const roll = Math.random();
        if (roll < 0.4) {
          // A — vuelo a posición random
          const x = Math.random() * window.innerWidth;
          const y = Math.random() * window.innerHeight;
          this.trackAmbient(gsap.to(cursor.el, { x, y, duration: 2 + Math.random() * 2, ease: 'sine.inOut', onComplete: drift }));
        } else if (roll < 0.75) {
          // B — mini-arco
          const ax = Math.random() * window.innerWidth;
          const ay = Math.random() * window.innerHeight;
          const bx = Math.random() * window.innerWidth;
          const by = Math.random() * window.innerHeight;
          this.trackAmbient(gsap.to(cursor.el, { x: ax, y: ay, duration: 1.2, ease: 'sine.inOut' }));
          this.trackAmbient(gsap.to(cursor.el, { x: bx, y: by, duration: 1.2, delay: 1.2, ease: 'sine.inOut', onComplete: drift }));
        } else {
          // C — saludar a otro cursor libre
          const other = this.cursors.find((c) => c !== cursor && !c.busy);
          if (!other) {
            this.trackAmbient(gsap.delayedCall(1, drift));
            return;
          }
          this.trackAmbient(gsap.to(cursor.el, { x: other.el.getBoundingClientRect().left, y: other.el.getBoundingClientRect().top, duration: 0.8, ease: 'power2.out' }));
          this.trackAmbient(gsap.to(other.el, { scale: 1.2, duration: 0.2, yoyo: true, repeat: 1, delay: 0.8 }));
          this.trackAmbient(gsap.to(cursor.el, { scale: 1.2, duration: 0.2, yoyo: true, repeat: 1, delay: 0.8, onComplete: drift }));
        }
      };
      this.trackAmbient(gsap.delayedCall(Math.random() * 2, drift));
    });
  }

  getFreeCursors(count: number): CursorItem[] {
    return this.cursors.filter((c) => !c.busy).slice(0, count);
  }

  sendToWork(cursors: CursorItem[], target: HTMLElement, padding: number): void {
    const rect = target.getBoundingClientRect();
    const token = ++this.animSeq;
    cursors.forEach((c, i) => {
      c.busy = true;
      c.animToken = token;
      const x = rect.left + padding + (i % 3) * (rect.width / 4);
      const y = rect.top + padding + (i % 2) * (rect.height / 3);
      gsap.to(c.el, {
        x, y,
        duration: 0.5,
        ease: 'power2.out',
        onInterrupt: () => {
          if (c.animToken === token) c.busy = false;
        },
      });
    });
  }

  disperseCursors(cursors: CursorItem[], delay: number): void {
    const token = ++this.animSeq;
    cursors.forEach((c) => {
      c.busy = true;
      c.animToken = token;
      const x = Math.random() * window.innerWidth;
      const y = Math.random() * window.innerHeight;
      gsap.to(c.el, {
        x, y,
        duration: 0.6 + Math.random() * 0.4,
        delay,
        ease: 'power1.inOut',
        onComplete: () => {
          if (c.animToken === token) c.busy = false;
        },
        onInterrupt: () => {
          if (c.animToken === token) c.busy = false;
        },
      });
    });
  }

  typewriteElement(el: HTMLElement, cursorIdx: number, onComplete?: () => void): void {
    if (this.destroyed) return;

    const words = Array.from(el.querySelectorAll('.word'));
    if (words.length > 0) {
      words.forEach((word) => {
        const w = word as HTMLElement;
        const em = w.querySelector('em');
        if (em) {
          const text = em.textContent || '';
          em.innerHTML = text.split('').map((ch) => `<span class="char">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
        } else {
          const text = w.textContent || '';
          w.innerHTML = text.split('').map((ch) => `<span class="char">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
        }
      });
    } else {
      const text = el.textContent || '';
      el.innerHTML = text.split('').map((ch) => `<span class="char">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
    }

    const chars = Array.from(el.querySelectorAll('.char')) as HTMLElement[];
    chars.forEach((ch) => {
      ch.style.display = 'inline-block';
      gsap.set(ch, { yPercent: 110, opacity: 0 });
    });

    const sc = this.cursors[cursorIdx % this.TOTAL];
    if (!sc || this.reduced) {
      chars.forEach((ch) => gsap.set(ch, { yPercent: 0, opacity: 1 }));
      if (onComplete) setTimeout(onComplete, 0);
      return;
    }

    const token = ++this.animSeq;
    sc.busy = true;
    sc.animToken = token;
    gsap.to(sc.el, { opacity: 0.9, duration: 0.3 });

    let i = 0;
    const typeNext = () => {
      if (this.destroyed || sc.animToken !== token) return;
      if (i >= chars.length) {
        sc.busy = false;
        gsap.to(sc.el, { opacity: 0.2, duration: 0.4, delay: 0.3 });
        if (onComplete) onComplete();
        return;
      }
      const char = chars[i];
      const rect = char.getBoundingClientRect();
      if (rect.width === 0) {
        i++;
        typeNext();
        return;
      }
      gsap.to(sc.el, {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        duration: Math.max(0.04, 0.12 - i * 0.001),
        ease: 'power1.inOut',
        onComplete: () => {
          if (this.destroyed || sc.animToken !== token) return;
          gsap.to(char, { yPercent: 0, opacity: 1, duration: 0.18, ease: 'back.out(2)' });
          i++;
          const timerId = window.setTimeout(() => {
            this.typewriteTimers.delete(timerId);
            typeNext();
          }, 18 + Math.random() * 30);
          this.typewriteTimers.add(timerId);
        },
      });
    };
    typeNext();
  }

  showSelBox(x: number, y: number, w: number, h: number, opacity = 0.5): void {
    if (!this.layer) return;
    if (this.selBox) this.selBox.remove();
    const box = document.createElement('div');
    box.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border:1.5px dashed rgba(100,160,255,${opacity});pointer-events:none;z-index:8450;opacity:0;`;
    this.layer.appendChild(box);
    this.selBox = box;
    gsap.to(box, { opacity: 1, duration: 0.2 });
  }

  hideSelBox(duration = 0.2): void {
    if (!this.selBox) return;
    const b = this.selBox;
    gsap.to(b, { opacity: 0, duration, onComplete: () => b.remove() });
    this.selBox = null;
  }

  // ─── NUEVA CONSTRUCCIÓN HIPER-DETALLADA ───────────────────────────────

  buildElement(
    targetEl: HTMLElement,
    type: 'title' | 'card' | 'media' | 'map',
    accentColor: string,
    onComplete?: () => void
  ): void {
    if (this.destroyed) return;
    const rect = targetEl.getBoundingClientRect();
    const phase = (ms: number, cb: () => void) => this.after(ms, cb);

    // FASE 1 — reconocimiento
    this.phaseRecognize(targetEl, rect);

    // FASE 2 — medición
    phase(600, () => this.phaseMeasure(rect));

    // FASE 3 — selection box
    phase(1100, () => this.phaseSelectionBox(rect));

    // FASE 4 — construcción
    phase(1600, () => {
      if (type === 'title') this.buildPixelTitle(targetEl, accentColor, () => {});
      else if (type === 'card') this.buildCard(targetEl, accentColor, () => {});
      else if (type === 'media') this.buildMedia(targetEl, accentColor, () => {});
      else if (type === 'map') this.buildMap(targetEl, accentColor, () => {});
    });

    // FASE 5 — verificación
    phase(3200, () => {
      const used = this.getFreeCursors(2);
      if (used.length >= 2) {
        const top = used[0];
        const bot = used[1];
        top.busy = true;
        bot.busy = true;
        gsap.to(top.el, { x: rect.left, y: rect.top, duration: 0.4, ease: 'power1.inOut' });
        gsap.to(bot.el, { x: rect.left, y: rect.bottom, duration: 0.4, ease: 'power1.inOut' });
        gsap.to(top.el, { x: rect.right, y: rect.top, duration: 0.4, delay: 0.4, ease: 'power1.inOut' });
        gsap.to(bot.el, { x: rect.right, y: rect.bottom, duration: 0.4, delay: 0.4, ease: 'power1.inOut', onComplete: () => {
          top.busy = false;
          bot.busy = false;
          this.hideSelBox(0.3);
          if (onComplete) onComplete();
        } });
      } else {
        this.hideSelBox(0.3);
        if (onComplete) onComplete();
      }
    });
  }

  private phaseRecognize(targetEl: HTMLElement, rect: DOMRect): void {
    if (!this.layer) return;
    // grilla de puntos
    const dots: HTMLElement[] = [];
    for (let x = rect.left; x < rect.right; x += 20) {
      for (let y = rect.top; y < rect.bottom; y += 20) {
        const d = document.createElement('div');
        d.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:2px;height:2px;border-radius:50%;background:rgba(100,160,255,0.08);opacity:0;pointer-events:none;z-index:8390;`;
        this.layer.appendChild(d);
        dots.push(d);
      }
    }
    gsap.to(dots, { opacity: 1, duration: 0.15, stagger: 0.01 });

    // 2 exploradores
    const explorers = this.getFreeCursors(2);
    if (explorers.length < 2) return;
    const e1 = explorers[0];
    const e2 = explorers[1];
    e1.busy = true; e2.busy = true;
    e1.role = 'explorer'; e2.role = 'explorer';

    gsap.set(e1.el, { x: rect.left - 50, y: rect.top + rect.height / 2 });
    gsap.set(e2.el, { x: rect.left + rect.width / 2, y: rect.top - 50 });

    gsap.to(e1.el, { x: rect.right + 50, y: rect.top + rect.height / 2, duration: 0.5, ease: 'power2.inOut' });
    gsap.to(e2.el, { x: rect.left + rect.width / 2, y: rect.bottom + 50, duration: 0.5, delay: 0.05, ease: 'power2.inOut', onComplete: () => {
      e1.busy = false; e2.busy = false;
      // fade grilla
      gsap.to(dots, { opacity: 0, duration: 0.3, delay: 0.1, onComplete: () => dots.forEach((d) => d.remove()) });
    } });
  }

  private phaseMeasure(rect: DOMRect): void {
    if (!this.layer) return;
    // línea horizontal
    const lineH = document.createElement('div');
    lineH.style.cssText = `position:fixed;top:${rect.top}px;left:${rect.left}px;height:1px;width:0;background:rgba(100,160,255,.6);pointer-events:none;z-index:8400;`;
    this.layer.appendChild(lineH);
    this.activeLines.push(lineH);

    const lineV = document.createElement('div');
    lineV.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:1px;height:0;background:rgba(100,160,255,.6);pointer-events:none;z-index:8400;`;
    this.layer.appendChild(lineV);
    this.activeLines.push(lineV);

    const mc = this.getFreeCursors(2);
    if (mc.length >= 1) {
      const c1 = mc[0]; c1.busy = true; c1.role = 'builder';
      gsap.set(c1.el, { x: rect.left, y: rect.top });
      gsap.to(c1.el, { x: rect.right, y: rect.top, duration: 0.4, ease: 'power1.inOut' });
      gsap.to(lineH, { width: rect.width, duration: 0.4, ease: 'power1.inOut' });
    }
    if (mc.length >= 2) {
      const c2 = mc[1]; c2.busy = true; c2.role = 'builder';
      gsap.set(c2.el, { x: rect.left, y: rect.top });
      gsap.to(c2.el, { x: rect.left, y: rect.bottom, duration: 0.4, delay: 0.1, ease: 'power1.inOut', onComplete: () => {
        mc.forEach((c) => (c.busy = false));
      } });
      gsap.to(lineV, { height: rect.height, duration: 0.4, delay: 0.1, ease: 'power1.inOut' });
    }
  }

  private phaseSelectionBox(rect: DOMRect): void {
    if (!this.layer) return;
    // fade líneas de medición
    this.activeLines.forEach((l) => gsap.to(l, { opacity: 0, duration: 0.25 }));
    this.activeLines = [];

    if (this.selBox) this.selBox.remove();
    const box = document.createElement('div');
    box.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:0;height:0;border:1.5px dashed rgba(100,160,255,.8);pointer-events:none;z-index:8450;opacity:0;`;
    this.layer.appendChild(box);
    this.selBox = box;
    gsap.to(box, { width: rect.width, height: rect.height, opacity: 1, duration: 0.35, ease: 'power2.out' });

    const corners = this.getFreeCursors(4);
    const pts = [
      { x: rect.left, y: rect.top },
      { x: rect.right, y: rect.top },
      { x: rect.left, y: rect.bottom },
      { x: rect.right, y: rect.bottom },
    ];
    corners.forEach((c, i) => {
      c.busy = true;
      c.role = 'builder';
      gsap.set(c.el, { x: pts[i].x, y: pts[i].y });
      gsap.to(c.el, { opacity: 0.9, scale: 1, duration: 0.3, delay: i * 0.05 });
    });
    // liberar esquinas tras la fase
    this.after(500, () => corners.forEach((c) => (c.busy = false)));
  }

  buildPixelTitle(el: HTMLElement, accentColor: string, onComplete?: () => void): void {
    if (this.destroyed) return;
    if (this.reduced) {
      gsap.set(el, { opacity: 1 });
      if (onComplete) onComplete();
      return;
    }
    const rect = el.getBoundingClientRect();
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(rect.width) + 4;
    canvas.height = Math.ceil(rect.height) + 4;
    canvas.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;pointer-events:none;z-index:8600;`;
    const ctx = canvas.getContext('2d')!;
    // renderizar texto
    const style = getComputedStyle(el);
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'top';
    // pintar palabras con color de acento en em
    const text = el.textContent || '';
    ctx.fillText(text, 2, 2);

    if (this.layer) this.layer.appendChild(canvas);
    gsap.set(el, { opacity: 0 });

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;

    // barra de progreso
    const bar = document.createElement('div');
    bar.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.bottom + 6}px;height:2px;width:0;background:linear-gradient(90deg,${accentColor},${accentColor}cc);pointer-events:none;z-index:8600;`;
    if (this.layer) this.layer.appendChild(bar);

    const builders = this.getFreeCursors(Math.min(6, Math.ceil(rect.width / 40)));
    builders.forEach((b) => (b.busy = true));

    const cols = builders.length || 1;
    const colWidth = Math.ceil(canvas.width / cols);
    let totalPixels = 0;
    let drawnPixels = 0;

    // contar pixeles no transparentes
    for (let i = 3; i < data.length; i += 4) if (data[i] > 10) totalPixels++;

    const revealCol = (colIndex: number, builder: CursorItem) => {
      const startX = colIndex * colWidth;
      const endX = Math.min(startX + colWidth, canvas.width);
      let y = canvas.height - 1;
      const drawNext = () => {
        if (this.destroyed) return;
        // dibujar una fila de la columna
        let rowDrawn = 0;
        for (let x = startX; x < endX; x++) {
          const idx = (y * canvas.width + x) * 4;
          if (data[idx + 3] > 10) {
            // glow previo
            ctx.shadowBlur = 4;
            ctx.shadowColor = accentColor;
            ctx.fillStyle = accentColor;
            ctx.globalAlpha = 0.4;
            ctx.fillRect(x - 1, y - 1, 3, 3);
            this.after(16, () => {
              ctx.globalAlpha = 1;
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(x, y, 1, 1);
            });
            drawnPixels++;
            rowDrawn++;
          }
        }
        // mover cursor
        gsap.to(builder.el, { x: rect.left + startX + colWidth / 2, y: rect.top + y, duration: 0.04, ease: 'none' });
        // progreso
        if (totalPixels > 0) {
          gsap.to(bar, { width: (drawnPixels / totalPixels) * rect.width, duration: 0.04, ease: 'none' });
        }
        y--;
        if (y >= 0) {
          this.after(3 + Math.random() * 2, drawNext);
        } else {
          // bounce
          gsap.to(builder.el, { scale: 1.2, duration: 0.1, yoyo: true, repeat: 1 });
          builder.busy = false;
          // verificar si todos terminaron
          if (builders.every((b) => !b.busy)) {
            // flash
            gsap.to(canvas, { filter: 'brightness(2)', duration: 0.1, yoyo: true, repeat: 1 });
            this.after(200, () => {
              gsap.to(canvas, { opacity: 0, duration: 0.4 });
              gsap.to(bar, { opacity: 0, duration: 0.4 });
              gsap.to(el, { opacity: 1, duration: 0.5 });
              builders.forEach((b) => (b.busy = false));
              if (onComplete) onComplete();
            });
          }
        }
      };
      this.after(colIndex * 40, drawNext);
    };

    builders.forEach((b, i) => revealCol(i, b));
    if (builders.length === 0) {
      gsap.set(el, { opacity: 1 });
      if (onComplete) onComplete();
    }
  }

  buildCard(el: HTMLElement, accentColor: string, onComplete?: () => void): void {
    if (this.destroyed) return;
    if (this.reduced) {
      gsap.set(el, { opacity: 1, y: 0 });
      if (onComplete) onComplete();
      return;
    }
    const rect = el.getBoundingClientRect();
    if (!this.layer) { if (onComplete) onComplete(); return; }

    // 1. BORDE — 4 cursores, 4 lados secuenciales
    const topDiv = document.createElement('div');
    const rightDiv = document.createElement('div');
    const bottomDiv = document.createElement('div');
    const leftDiv = document.createElement('div');

    const mk = (extra: string) => {
      const d = document.createElement('div');
      d.style.cssText = `position:fixed;pointer-events:none;z-index:8460;background:${accentColor};opacity:.6;${extra}`;
      this.layer!.appendChild(d);
      return d;
    };
    topDiv.style.cssText = ''; // placeholder
    const t = mk(`top:${rect.top}px;left:${rect.left}px;width:0;height:1px;`);
    const r = mk(`top:${rect.top}px;left:${rect.right}px;width:1px;height:0;`);
    const b = mk(`top:${rect.bottom}px;left:${rect.right}px;width:0;height:1px;transform:translateX(-100%);`);
    const l = mk(`top:${rect.bottom}px;left:${rect.left}px;width:1px;height:0;transform:translateY(-100%);`);

    const cs = this.getFreeCursors(4);
    // lado top
    if (cs[0]) {
      cs[0].busy = true;
      gsap.set(cs[0].el, { x: rect.left, y: rect.top });
      gsap.to(cs[0].el, { x: rect.right, y: rect.top, duration: 0.2, ease: 'power1.inOut' });
      gsap.to(t, { width: rect.width, duration: 0.2, ease: 'power1.inOut' });
    }
    // lado right
    if (cs[1]) {
      cs[1].busy = true;
      gsap.set(cs[1].el, { x: rect.right, y: rect.top });
      gsap.to(cs[1].el, { x: rect.right, y: rect.bottom, duration: 0.2, delay: 0.2, ease: 'power1.inOut' });
      gsap.to(r, { height: rect.height, duration: 0.2, delay: 0.2, ease: 'power1.inOut' });
    }
    // lado bottom
    if (cs[2]) {
      cs[2].busy = true;
      gsap.set(cs[2].el, { x: rect.right, y: rect.bottom });
      gsap.to(cs[2].el, { x: rect.left, y: rect.bottom, duration: 0.2, delay: 0.4, ease: 'power1.inOut' });
      gsap.to(b, { width: rect.width, duration: 0.2, delay: 0.4, ease: 'power1.inOut' });
    }
    // lado left
    if (cs[3]) {
      cs[3].busy = true;
      gsap.set(cs[3].el, { x: rect.left, y: rect.bottom });
      gsap.to(cs[3].el, { x: rect.left, y: rect.top, duration: 0.2, delay: 0.6, ease: 'power1.inOut', onComplete: () => {
        cs.forEach((c) => (c.busy = false));
        // 2. RELLENO
        const fill = document.createElement('div');
        fill.style.cssText = `position:absolute;inset:0;background:#060810;height:0;pointer-events:none;z-index:-1;`;
        el.style.position = el.style.position || 'relative';
        el.appendChild(fill);
        const fc = this.getFreeCursors(1)[0];
        if (fc) { fc.busy = true; gsap.set(fc.el, { x: rect.left + rect.width / 2, y: rect.top }); gsap.to(fc.el, { y: rect.bottom, duration: 0.4, ease: 'power2.out' }); }
        gsap.to(fill, { height: '100%', duration: 0.4, ease: 'power2.out', onComplete: () => {
          if (fc) fc.busy = false;
          // 3. ELEMENTOS INTERNOS
          const children = Array.from(el.children) as HTMLElement[];
          children.forEach((child, idx) => {
            gsap.set(child, { opacity: 0, y: 10 });
            const c = this.getFreeCursors(1)[0];
            this.after(idx * 150 + 100, () => {
              if (c) {
                c.busy = true;
                const cr = child.getBoundingClientRect();
                gsap.set(c.el, { x: cr.left + cr.width / 2, y: cr.top + cr.height / 2, scale: 1 });
                gsap.to(c.el, { scale: 1.3, duration: 0.075, yoyo: true, repeat: 1, onComplete: () => { c.busy = false; } });
              }
              gsap.to(child, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' });
            });
          });
          this.after(children.length * 150 + 400, () => {
            // limpiar bordes
            [t, r, b, l].forEach((d) => gsap.to(d, { opacity: 0, duration: 0.3, onComplete: () => d.remove() }));
            gsap.set(el, { opacity: 1 });
            if (onComplete) onComplete();
          });
        } });
      } });
    }
  }

  buildMedia(el: HTMLElement, accentColor: string, onComplete?: () => void): void {
    if (this.destroyed) return;
    if (this.reduced) { gsap.set(el, { opacity: 1, scale: 1 }); if (onComplete) onComplete(); return; }
    const rect = el.getBoundingClientRect();
    if (!this.layer) { if (onComplete) onComplete(); return; }

    gsap.set(el, { opacity: 0, scale: 0.92 });
    const corners = this.getFreeCursors(4);
    const pts = [
      { x: rect.left, y: rect.top },
      { x: rect.right, y: rect.top },
      { x: rect.left, y: rect.bottom },
      { x: rect.right, y: rect.bottom },
    ];
    corners.forEach((c, i) => {
      c.busy = true;
      gsap.set(c.el, { x: pts[i].x, y: pts[i].y });
    });
    gsap.to(el, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.5)', onComplete: () => corners.forEach((c) => (c.busy = false)) });

    // scanline overlay
    const overlay = document.createElement('div');
    overlay.style.cssText = `position:absolute;inset:0;background:#050505;z-index:5;pointer-events:none;`;
    el.style.position = el.style.position || 'relative';
    el.appendChild(overlay);

    const slices = 20;
    const sliceH = (rect.height || 200) / slices;
    const sliceEls: HTMLElement[] = [];
    for (let i = 0; i < slices; i++) {
      const s = document.createElement('div');
      s.style.cssText = `position:absolute;left:0;top:${i * sliceH}px;width:100%;height:${sliceH + 1}px;background:#050505;opacity:1;`;
      overlay.appendChild(s);
      sliceEls.push(s);
    }

    sliceEls.forEach((s, i) => {
      gsap.to(s, { opacity: 0, duration: 0.12, delay: i * 0.04, ease: 'power1.out' });
    });

    this.after(slices * 40 + 200, () => {
      overlay.remove();
      corners.forEach((c) => (c.busy = false));
      if (onComplete) onComplete();
    });
  }

  buildMap(el: HTMLElement, accentColor: string, onComplete?: () => void): void {
    if (this.destroyed) return;
    if (this.reduced) { gsap.set(el, { opacity: 1 }); if (onComplete) onComplete(); return; }
    const rect = el.getBoundingClientRect();
    if (!this.layer) { if (onComplete) onComplete(); return; }

    gsap.set(el, { opacity: 0 });
    gsap.to(el, { opacity: 1, duration: 0.3 });

    // iframe grayscale handled by caller; paint-reveal div
    const reveal = document.createElement('div');
    reveal.style.cssText = `position:absolute;top:0;left:0;height:100%;width:0;background:transparent;box-shadow:4px 0 20px ${accentColor}80;pointer-events:none;z-index:6;`;
    el.style.position = el.style.position || 'relative';
    el.appendChild(reveal);

    const painters = this.getFreeCursors(3);
    painters.forEach((p) => (p.busy = true));

    gsap.to(reveal, { width: '100%', duration: 1.2, ease: 'power1.inOut', onUpdate: () => {
      const r = reveal.getBoundingClientRect();
      painters.forEach((p, i) => {
        gsap.set(p.el, { x: r.right, y: rect.top + rect.height * (0.2 + i * 0.3) + (Math.random() - 0.5) * 6 });
      });
    }, onComplete: () => {
      painters.forEach((p) => (p.busy = false));
      // pin
      const pin = document.createElement('div');
      pin.style.cssText = `position:fixed;left:${rect.left + rect.width / 2}px;top:${rect.top + rect.height / 2}px;width:12px;height:12px;border-radius:50%;background:${accentColor};transform:translate(-50%,-50%) scale(0);z-index:9000;pointer-events:none;`;
      this.layer!.appendChild(pin);
      gsap.to(pin, { scale: 1.4, duration: 0.2, ease: 'back.out(2)', onComplete: () => {
        gsap.to(pin, { scale: 1, duration: 0.2, ease: 'elastic.out(1.2)' });
        gsap.to(pin, { y: -8, duration: 0.3, yoyo: true, repeat: 2, delay: 0.2 });
      } });
      this.after(900, () => {
        pin.remove();
        reveal.remove();
        if (onComplete) onComplete();
      });
    } });
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.pauseTokens.clear();
    this.freezeAmbient();
    this.driftTimers.forEach((t) => window.clearInterval(t));
    this.driftTimers = [];
    this.typewriteTimers.forEach((t) => window.clearTimeout(t));
    this.typewriteTimers.clear();
    this.timeouts.forEach((t) => window.clearTimeout(t));
    this.timeouts.clear();
    this.cursors.forEach((c) => {
      c.el.remove();
      c.trail.remove();
    });
    this.cursors = [];
    this.activeLines.forEach((l) => l.remove());
    this.activeLines = [];
    if (this.selBox) { this.selBox.remove(); this.selBox = null; }
    this.layer = null;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
