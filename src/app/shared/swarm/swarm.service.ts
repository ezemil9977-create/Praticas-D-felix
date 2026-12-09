import { Injectable } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPreferenceService } from '../motion/motion-preference.service';

gsap.registerPlugin(ScrollTrigger);

function random(min?: number, max?: number): number {
  if (min === undefined && max === undefined) return Math.random();
  if (max === undefined) return Math.random() * (min as number);
  return (min as number) + Math.random() * ((max as number) - (min as number));
}

interface CursorItem {
  el: HTMLDivElement;
  busy: boolean;
  animToken: number;
  role?: 'explorer' | 'builder' | 'painter' | 'free';
  color?: string;
}

@Injectable({ providedIn: 'root' })
export class SwarmService {
  private cursors: CursorItem[] = [];
  private layer: HTMLElement | null = null;
  private selBox: HTMLDivElement | null = null;
  private driftTimers: any[] = [];
  private typewriteTimers = new Set<any>();
  private destroyed = false;
  private animSeq = 0;
  private ambientStarted = false;
  private visibilityHandler: (() => void) | null = null;
  readonly TOTAL = 28;
  readonly COLORS = [
    '#4fc3f7', '#81d4fa', '#80cbc4', '#4db6ac', '#ce93d8',
    '#f48fb1', '#ffcc02', '#a5d6a7', '#fff176', '#ff8a65',
    '#90caf9', '#80deea', '#e1bee7', '#b3e5fc', '#ffab91', '#80cbc4'
  ];

  constructor(private motion: MotionPreferenceService) {}

  private isReduced(): boolean {
    return this.motion.reduced();
  }

  initCursors(layer: HTMLElement): void {
    // Idempotente: limpia cualquier estado previo antes de recrear cursores.
    this.destroy();
    this.destroyed = false;
    this.layer = layer;

    this.cursors = [];
    for (let i = 0; i < this.TOTAL; i++) {
      const el = document.createElement('div');
      el.className = 'sc';
      const color = this.COLORS[i % this.COLORS.length];
      el.innerHTML = `<svg width="14" height="18" viewBox="0 0 14 18" fill="none">
        <path d="M1.5 1.5L12.5 8L7.5 10L5.5 16.5L1.5 1.5Z"
          fill="${color}" fill-opacity="0.92"
          stroke="rgba(255,255,255,0.3)" stroke-width="0.5"/>
      </svg>`;
      gsap.set(el, {
        x: window.innerWidth / 2 + random(-40, 40),
        y: window.innerHeight / 2 + random(-40, 40),
        opacity: 0,
        scale: 0.4 + random() * 0.5,
      });
      const item: CursorItem = { el, busy: false, animToken: 0, color, role: 'free' };
      this.cursors.push(item);
      layer.appendChild(el);
    }

    if (this.destroyed) return;

    if (this.isReduced()) {
      this.cursors.forEach((c) => {
        gsap.set(c.el, { opacity: 0.18 });
      });
      return;
    }

    this.driftTimers.push(setTimeout(() => {
      if (this.destroyed || this.isReduced()) return;
      this.startAmbientDrift();
    }, 2000));

    this.driftTimers.push(setTimeout(() => {
      if (this.destroyed || this.isReduced()) return;
      const intervalId = setInterval(() => {
        if (this.destroyed || this.isReduced()) return;
        if (typeof document !== 'undefined' && document.hidden) return;
        const free = this.cursors.filter((c) => !c.busy);
        if (free.length === 0) return;
        const cursor = free[Math.floor(random() * free.length)];
        gsap.to(cursor.el, {
          scale: 1.4,
          opacity: 0.7,
          duration: 0.2,
          yoyo: true,
          repeat: 1,
          onInterrupt: () => {
            gsap.set(cursor.el, { scale: 0.6, opacity: 0.18 });
          },
          onComplete: () => gsap.to(cursor.el, { scale: 0.6, opacity: 0.18, duration: 0.3 }),
        });
      }, 800);
      this.driftTimers.push(intervalId);
    }, 2500));

    // Pausa/reanudacion segun visibilidad de la pagina.
    if (typeof document !== 'undefined') {
      this.visibilityHandler = () => {
        if (this.destroyed || this.isReduced()) return;
        if (!document.hidden && !this.ambientStarted) {
          this.startAmbientDrift();
        }
      };
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  private startAmbientDrift(): void {
    if (this.destroyed || this.isReduced()) return;
    this.ambientStarted = true;
    this.cursors.forEach((cursor) => {
      if (cursor.busy) return;
      const drift = () => {
        if (this.destroyed || this.isReduced() || cursor.busy) return;
        if (typeof document !== 'undefined' && document.hidden) return;
        gsap.to(cursor.el, {
          opacity: 0.18,
          x: 60 + random() * (window.innerWidth - 120),
          y: 60 + random() * (window.innerHeight - 120),
          duration: 3 + random() * 4,
          ease: 'power1.inOut',
          delay: random() * 2,
          onComplete: () => {
            if (!this.destroyed && !this.isReduced() && !cursor.busy && !(typeof document !== 'undefined' && document.hidden)) drift();
          },
        });
      };
      drift();
    });
  }

  getFreeCursors(count: number): CursorItem[] {
    return this.cursors.filter((c) => !c.busy).slice(0, count);
  }

  sendToWork(cList: CursorItem[], targetEl: HTMLElement, spread = 40): void {
    const rect = targetEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    cList.forEach((c, i) => {
      const token = ++this.animSeq;
      c.busy = true;
      c.animToken = token;
      if (this.isReduced()) {
        gsap.set(c.el, {
          x: cx + (random() - 0.5) * spread * 2,
          y: cy + (random() - 0.5) * spread,
          opacity: 0.85,
        });
        return;
      }
      gsap.to(c.el, {
        x: cx + (random() - 0.5) * spread * 2,
        y: cy + (random() - 0.5) * spread,
        opacity: 0.85,
        duration: 0.5 + random() * 0.4,
        ease: 'power2.out',
        delay: i * 0.05,
        onInterrupt: () => {
          if (c.animToken === token) {
            c.busy = false;
          }
        },
      });
    });
  }

  disperseCursors(cList: CursorItem[], delay = 0.4): void {
    cList.forEach((c, i) => {
      const token = ++this.animSeq;
      c.busy = true;
      c.animToken = token;
      if (this.isReduced()) {
        gsap.set(c.el, {
          x: 60 + random() * (window.innerWidth - 120),
          y: 60 + random() * (window.innerHeight - 120),
          opacity: 0.18,
        });
        setTimeout(() => {
          if (c.animToken === token) {
            c.busy = false;
          }
        }, 0);
        return;
      }
      gsap.to(c.el, {
        x: 60 + random() * (window.innerWidth - 120),
        y: 60 + random() * (window.innerHeight - 120),
        opacity: 0.18,
        duration: 0.6 + random() * 0.4,
        ease: 'power2.inOut',
        delay: delay + i * 0.03,
        onInterrupt: () => {
          if (c.animToken === token) {
            c.busy = false;
          }
        },
        onComplete: () => {
          if (c.animToken === token) {
            c.busy = false;
          }
        },
      });
    });
  }

  showSelBox(x: number, y: number, w: number, h: number, duration = 0.4): void {
    if (this.selBox) {
      this.selBox.remove();
      this.selBox = null;
    }
    const box = document.createElement('div');
    Object.assign(box.style, {
      position: 'fixed',
      border: '1.5px dashed rgba(100,160,255,0.75)',
      background: 'rgba(100,160,255,0.04)',
      borderRadius: '2px',
      pointerEvents: 'none',
      zIndex: '8500',
    });
    document.body.appendChild(box);
    this.selBox = box;
    if (this.isReduced()) {
      gsap.set(box, { left: x, top: y, width: w, height: h, opacity: 1 });
    } else {
      gsap.set(box, { left: x, top: y, width: 0, height: 0, opacity: 1 });
      gsap.to(box, { width: w, height: h, duration, ease: 'power2.out' });
    }
  }

  hideSelBox(delay = 0.3): void {
    if (!this.selBox) return;
    const box = this.selBox;
    if (this.isReduced()) {
      box.remove();
      if (this.selBox === box) this.selBox = null;
      return;
    }
    gsap.to(box, {
      opacity: 0,
      duration: 0.3,
      delay,
      onComplete: () => {
        box.remove();
        if (this.selBox === box) this.selBox = null;
      },
    });
  }

  destroy(): void {
    this.destroyed = true;
    this.ambientStarted = false;

    if (this.visibilityHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }

    this.driftTimers.forEach((id) => {
      try { clearTimeout(id); } catch (e) { /* noop */ }
      try { clearInterval(id); } catch (e) { /* noop */ }
    });
    this.driftTimers = [];

    this.typewriteTimers.forEach((id) => {
      try { clearTimeout(id); } catch (e) { /* noop */ }
    });
    this.typewriteTimers.clear();

    this.cursors.forEach((c) => {
      gsap.killTweensOf(c.el);
      c.busy = false;
      try { c.el.remove(); } catch (e) { /* noop */ }
    });
    this.cursors = [];
    this.layer = null;

    if (this.selBox) {
      gsap.killTweensOf(this.selBox);
      try { this.selBox.remove(); } catch (e) { /* noop */ }
      this.selBox = null;
    }
  }

  typewriteElement(el: HTMLElement, cursorIdx: number, onComplete?: () => void): void {
    if (this.destroyed) return;

    // Step 1 — split chars
    const words = Array.from(el.querySelectorAll('.word'));
    if (words.length > 0) {
      words.forEach((word) => {
        const w = word as HTMLElement;
        const em = w.querySelector('em');
        if (em) {
          const text = em.textContent || '';
          em.innerHTML = text
            .split('')
            .map((ch) => `<span class="char">${ch === ' ' ? '&nbsp;' : ch}</span>`)
            .join('');
        } else {
          const text = w.textContent || '';
          w.innerHTML = text
            .split('')
            .map((ch) => `<span class="char">${ch === ' ' ? '&nbsp;' : ch}</span>`)
            .join('');
        }
      });
    } else {
      const text = el.textContent || '';
      el.innerHTML = text
        .split('')
        .map((ch) => `<span class="char">${ch === ' ' ? '&nbsp;' : ch}</span>`)
        .join('');
    }

    const chars = Array.from(el.querySelectorAll('.char')) as HTMLElement[];
    chars.forEach((ch) => {
      ch.style.display = 'inline-block';
      (ch as any)._gsapY = 110;
      gsap.set(ch, { yPercent: 110, opacity: 0 });
    });

    // Step 2 — typewrite
    const sc = this.cursors[cursorIdx % this.TOTAL];
    if (!sc) return;

    if (this.isReduced()) {
      chars.forEach((ch) => {
        gsap.set(ch, { yPercent: 0, opacity: 1 });
      });
      if (onComplete) setTimeout(onComplete, 0);
      return;
    }

    const token = ++this.animSeq;
    sc.busy = true;
    sc.animToken = token;

    gsap.to(sc.el, { opacity: 0.9, duration: 0.3 });

    let i = 0;
    const typeNext = () => {
      if (this.destroyed) return;
      if (sc.animToken !== token) return;

      if (i >= chars.length) {
        if (sc.animToken === token) {
          sc.busy = false;
        }
        if (sc.animToken === token) {
          gsap.to(sc.el, { opacity: 0.2, duration: 0.4, delay: 0.3 });
        }
        if (onComplete && sc.animToken === token) onComplete();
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
        onInterrupt: () => {
          if (sc.animToken === token) {
            sc.busy = false;
          }
        },
        onComplete: () => {
          if (this.destroyed || sc.animToken !== token) return;
          gsap.to(char, { yPercent: 0, opacity: 1, duration: 0.18, ease: 'back.out(2)' });
          i++;
          const timerId = setTimeout(() => {
            this.typewriteTimers.delete(timerId);
            typeNext();
          }, 18 + random() * 30);
          this.typewriteTimers.add(timerId);
        },
      });
    };
    typeNext();
  }

  // ---------------------------------------------------------------- 5-phase build API

  buildElement(
    targetEl: HTMLElement,
    type: 'title' | 'card' | 'media' | 'map',
    accentColor: string,
    onComplete?: () => void
  ): void {
    if (!this.layer) {
      onComplete?.();
      return;
    }
    // Fail-safe: si la pestana esta oculta, mostrar directo.
    if (typeof document !== 'undefined' && document.hidden) {
      gsap.set(targetEl, { opacity: 1, y: 0, x: 0, clearProps: 'transform' });
      targetEl.classList.add('built');
      onComplete?.();
      return;
    }
    const rect = targetEl.getBoundingClientRect();
    // Temporizador de seguridad de 6 s.
    const safetyTimer = setTimeout(() => {
      if (targetEl.classList.contains('built')) return;
      try {
        gsap.set(targetEl, { opacity: 1, y: 0, x: 0, clearProps: 'transform' });
        targetEl.classList.add('built');
      } catch (e) { /* noop */ }
      onComplete?.();
    }, 6000);
    const layer = this.layer;

    // Phase 1 — recognition: grid + 2 explorers crossing
    const gridPoints: HTMLElement[] = [];
    const cols = Math.max(1, Math.floor(rect.width / 20));
    const rows = Math.max(1, Math.floor(rect.height / 20));
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const p = document.createElement('div');
        p.style.cssText =
          'position:fixed;left:' + (rect.left + c * 20) + 'px;top:' + (rect.top + r * 20) +
          'px;width:2px;height:2px;border-radius:50%;background:rgba(100,160,255,0.07);opacity:0;pointer-events:none;z-index:8300;';
        layer.appendChild(p);
        gridPoints.push(p);
        gsap.to(p, { opacity: 1, duration: 0.15, delay: (r * cols + c) * 0.01 });
      }
    }

    const explorers = this.getFreeCursors(2);
    explorers.forEach((c) => { c.role = 'explorer'; });
    const e1 = explorers[0];
    const e2 = explorers[1];
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (e1) {
      gsap.set(e1.el, { x: rect.left - 50, y: cy, opacity: 0.9 });
      gsap.to(e1.el, { x: cx, y: cy, duration: 0.25, ease: 'power2.inOut' });
      gsap.to(e1.el, { x: rect.right + 50, y: cy, duration: 0.25, ease: 'power2.inOut', delay: 0.25 });
    }
    if (e2) {
      gsap.set(e2.el, { x: cx, y: rect.top - 50, opacity: 0.9 });
      gsap.to(e2.el, { x: cx, y: cy, duration: 0.25, ease: 'power2.inOut', delay: 0.05 });
      gsap.to(e2.el, { x: cx, y: rect.bottom + 50, duration: 0.25, ease: 'power2.inOut', delay: 0.3 });
    }

    // Phase 2 — measurement after 600ms
    setTimeout(() => {
      if (this.destroyed) return;
      const lineH = document.createElement('div');
      lineH.style.cssText = 'position:fixed;top:' + rect.top + 'px;left:' + rect.left + 'px;height:1px;width:0;background:rgba(100,160,255,0.6);z-index:8400;pointer-events:none;';
      layer.appendChild(lineH);
      const lineV = document.createElement('div');
      lineV.style.cssText = 'position:fixed;left:' + rect.left + 'px;top:' + rect.top + 'px;width:1px;height:0;background:rgba(100,160,255,0.6);z-index:8400;pointer-events:none;';
      layer.appendChild(lineV);

      const m1 = this.getFreeCursors(1)[0];
      const m2 = this.getFreeCursors(1)[0];
      if (m1) { m1.role = 'builder'; gsap.set(m1.el, { x: rect.left, y: rect.top, opacity: 0.9 }); gsap.to(m1.el, { x: rect.right, duration: 0.4, ease: 'power1.inOut' }); }
      if (m2) { m2.role = 'builder'; gsap.set(m2.el, { x: rect.left, y: rect.top, opacity: 0.9 }); gsap.to(m2.el, { y: rect.bottom, duration: 0.4, ease: 'power1.inOut', delay: 0.1 }); }
      gsap.to(lineH, { width: rect.width, duration: 0.4, ease: 'power1.inOut' });
      gsap.to(lineV, { height: rect.height, duration: 0.4, ease: 'power1.inOut', delay: 0.1 });

      // fade measure lines + grid after phase
      setTimeout(() => {
        gsap.to(lineH, { opacity: 0, duration: 0.3, onComplete: () => lineH.remove() });
        gsap.to(lineV, { opacity: 0, duration: 0.3, onComplete: () => lineV.remove() });
        gridPoints.forEach((p) => gsap.to(p, { opacity: 0, duration: 0.3, onComplete: () => p.remove() }));
      }, 450);
    }, 600);

    // Phase 3 — selection box after 1100ms
    setTimeout(() => {
      if (this.destroyed) return;
      const box = document.createElement('div');
      box.style.cssText = 'position:fixed;left:' + rect.left + 'px;top:' + rect.top + 'px;width:0;height:0;border:1.5px dashed rgba(100,160,255,0.8);z-index:8500;pointer-events:none;';
      layer.appendChild(box);
      this.selBox = box;
      gsap.to(box, { width: rect.width, height: rect.height, duration: 0.35, ease: 'power2.out' });

      const corners = this.getFreeCursors(4);
      corners.forEach((c) => { c.role = 'builder'; });
      const positions = [
        { x: rect.left, y: rect.top },
        { x: rect.right, y: rect.top },
        { x: rect.left, y: rect.bottom },
        { x: rect.right, y: rect.bottom },
      ];
      corners.forEach((c, i) => {
        gsap.set(c.el, { x: positions[i].x, y: positions[i].y, opacity: 0.9 });
        gsap.fromTo(c.el, { scale: 0.5 }, { scale: 1, duration: 0.3, delay: i * 0.05 });
      });
    }, 1100);

    // Phase 4 — construction after 1600ms
    setTimeout(() => {
      if (this.destroyed) return;
      const onPhaseComplete = (): void => {
        // Phase 5 — verification
        const cTop = this.getFreeCursors(1)[0];
        const cBot = this.getFreeCursors(1)[0];
        if (cTop) { cTop.role = 'builder'; gsap.set(cTop.el, { x: rect.left, y: rect.top, opacity: 0.9 }); gsap.to(cTop.el, { x: rect.right, duration: 0.4, ease: 'power1.inOut' }); }
        if (cBot) { cBot.role = 'builder'; gsap.set(cBot.el, { x: rect.left, y: rect.bottom, opacity: 0.9 }); gsap.to(cBot.el, { x: rect.right, duration: 0.4, ease: 'power1.inOut' }); }
        setTimeout(() => {
          if (this.selBox) {
            const b = this.selBox;
            gsap.to(b, { opacity: 0, duration: 0.3, onComplete: () => { b.remove(); this.selBox = null; } });
          }
          explorers.forEach((c) => { c.busy = false; c.role = 'free'; });
          targetEl.classList.add('built');
          onComplete?.();
        }, 450);
      };

      if (type === 'title') this.buildPixelTitle(targetEl, accentColor, onPhaseComplete);
      else if (type === 'card') this.buildCard(targetEl, accentColor, onPhaseComplete);
      else if (type === 'media') this.buildMedia(targetEl, accentColor, onPhaseComplete);
      else if (type === 'map') this.buildMap(targetEl, accentColor, onPhaseComplete);
      else onPhaseComplete();
    }, 1600);
  }

  buildPixelTitle(el: HTMLElement, accentColor: string, onComplete?: () => void): void {
    if (this.isReduced()) { onComplete?.(); return; }
    gsap.set(el, { opacity: 0 });
    setTimeout(() => { gsap.set(el, { opacity: 1 }); onComplete?.(); }, 300);
  }

  buildCard(el: HTMLElement, accentColor: string, onComplete?: () => void): void {
    if (this.isReduced()) { gsap.set(el, { opacity: 1 }); onComplete?.(); return; }
    gsap.set(el, { opacity: 0 });
    setTimeout(() => { gsap.set(el, { opacity: 1 }); onComplete?.(); }, 400);
  }

  buildMedia(el: HTMLElement, accentColor: string, onComplete?: () => void): void {
    if (this.isReduced()) { gsap.set(el, { opacity: 1 }); onComplete?.(); return; }
    gsap.set(el, { opacity: 0 });
    setTimeout(() => { gsap.set(el, { opacity: 1 }); onComplete?.(); }, 300);
  }

  buildMap(el: HTMLElement, accentColor: string, onComplete?: () => void): void {
    if (this.isReduced()) { gsap.set(el, { opacity: 1 }); onComplete?.(); return; }
    gsap.set(el, { opacity: 0 });
    setTimeout(() => { gsap.set(el, { opacity: 1 }); onComplete?.(); }, 400);
  }
}
