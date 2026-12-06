import { Injectable } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function random(min?: number, max?: number): number {
  if (min === undefined && max === undefined) return Math.random();
  if (max === undefined) return Math.random() * (min as number);
  return (min as number) + Math.random() * ((max as number) - (min as number));
}

interface CursorItem {
  el: HTMLDivElement;
  busy: boolean;
}

@Injectable({ providedIn: 'root' })
export class SwarmService {
  private cursors: CursorItem[] = [];
  private selBox: HTMLDivElement | null = null;
  private driftTimers: any[] = [];
  readonly TOTAL = 22;
  readonly COLORS = [
    '#4fc3f7', '#81d4fa', '#80cbc4', '#4db6ac', '#ce93d8',
    '#f48fb1', '#ffcc02', '#a5d6a7', '#fff176', '#ff8a65',
    '#90caf9', '#80deea', '#e1bee7', '#b3e5fc', '#ffab91', '#80cbc4'
  ];

  initCursors(layer: HTMLElement): void {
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
      const item: CursorItem = { el, busy: false };
      this.cursors.push(item);
      layer.appendChild(el);
    }
    setTimeout(() => this.startAmbientDrift(), 2000);
    setTimeout(() => {
      setInterval(() => {
        const free = this.cursors.filter((c) => !c.busy);
        if (free.length === 0) return;
        const cursor = free[Math.floor(random() * free.length)];
        gsap.to(cursor.el, {
          scale: 1.4,
          opacity: 0.7,
          duration: 0.2,
          yoyo: true,
          repeat: 1,
          onComplete: () => gsap.to(cursor.el, { scale: 0.6, opacity: 0.18, duration: 0.3 }),
        });
      }, 800);
    }, 2500);
  }

  private startAmbientDrift(): void {
    this.cursors.forEach((cursor) => {
      if (cursor.busy) return;
      const drift = () => {
        if (cursor.busy) return;
        gsap.to(cursor.el, {
          opacity: 0.18,
          x: 60 + random() * (window.innerWidth - 120),
          y: 60 + random() * (window.innerHeight - 120),
          duration: 3 + random() * 4,
          ease: 'power1.inOut',
          delay: random() * 2,
          onComplete: () => {
            if (!cursor.busy) drift();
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
      c.busy = true;
      gsap.to(c.el, {
        x: cx + (random() - 0.5) * spread * 2,
        y: cy + (random() - 0.5) * spread,
        opacity: 0.85,
        duration: 0.5 + random() * 0.4,
        ease: 'power2.out',
        delay: i * 0.05,
      });
    });
  }

  disperseCursors(cList: CursorItem[], delay = 0.4): void {
    cList.forEach((c, i) => {
      gsap.to(c.el, {
        x: 60 + random() * (window.innerWidth - 120),
        y: 60 + random() * (window.innerHeight - 120),
        opacity: 0.18,
        duration: 0.6 + random() * 0.4,
        ease: 'power2.inOut',
        delay: delay + i * 0.03,
        onComplete: () => {
          c.busy = false;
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
    gsap.set(box, { left: x, top: y, width: 0, height: 0, opacity: 1 });
    gsap.to(box, { width: w, height: h, duration, ease: 'power2.out' });
  }

  hideSelBox(delay = 0.3): void {
    if (!this.selBox) return;
    const box = this.selBox;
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

  typewriteElement(el: HTMLElement, cursorIdx: number, onComplete?: () => void): void {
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
    sc.busy = true;
    gsap.to(sc.el, { opacity: 0.9, duration: 0.3 });

    let i = 0;
    const typeNext = () => {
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
          gsap.to(char, { yPercent: 0, opacity: 1, duration: 0.18, ease: 'back.out(2)' });
          i++;
          setTimeout(typeNext, 18 + random() * 30);
        },
      });
    };
    typeNext();
  }
}