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
}

@Injectable({ providedIn: 'root' })
export class SwarmService {
  private cursors: CursorItem[] = [];
  private selBox: HTMLDivElement | null = null;
  private driftTimers: any[] = [];
  private typewriteTimers = new Set<any>();
  private destroyed = false;
  private animSeq = 0;
  private ambientStarted = false;
  private visibilityHandler: (() => void) | null = null;
  readonly TOTAL = 22;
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
      const item: CursorItem = { el, busy: false, animToken: 0 };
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
}