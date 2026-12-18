import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  OnDestroy,
  Output,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { MotionPreferenceService } from '../../shared/motion/motion-preference.service';

const COLORS = [
  '#4fc3f7',
  '#81d4fa',
  '#b3e5fc',
  '#80cbc4',
  '#4db6ac',
  '#ce93d8',
  '#f48fb1',
  '#ffcc02',
  '#a5d6a7',
  '#fff176',
  '#ff8a65',
  '#90caf9',
  '#80deea',
  '#e1bee7',
];

const CURSOR_SVG =
  '<svg width="18" height="22" viewBox="0 0 18 22" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="M1 1l16 8.6-7.3 1.9-3.3 6.9L1 1z" fill="currentColor" stroke="rgba(0,0,0,.4)" stroke-width="1"/>' +
  '</svg>';

@Component({
  selector: 'app-swarm-intro',
  standalone: false,
  styleUrl: './swarm-intro.scss',
  templateUrl: './swarm-intro.html',
  // Los elementos del enjambre se crean con createElement, por lo que no llevan
  // el atributo de encapsulación y necesitan los estilos sin scope.
  encapsulation: ViewEncapsulation.None,
})
export class SwarmIntroComponent implements AfterViewInit, OnDestroy {
  @Output() introComplete = new EventEmitter<void>();
  @ViewChild('stage', { static: true }) stageRef!: ElementRef<HTMLDivElement>;

  stage!: HTMLDivElement;
  cursors: Array<{ el: HTMLDivElement; x: number; y: number }> = [];
  wfEls: HTMLElement[] = [];
  phaseText = 'fase 00 · despliegue del enjambre';

  private finished = false;
  /** Timelines de la intro; se matan al salir sin tocar animaciones ajenas. */
  private readonly timelines: gsap.core.Timeline[] = [];

  constructor(private readonly cdr: ChangeDetectorRef, private readonly motion: MotionPreferenceService) {}

  ngAfterViewInit(): void {
    this.stage = this.stageRef.nativeElement;
    const reduced = this.motion.reduced();
    if (reduced) {
      this.finished = true;
      this.introComplete.emit();
      this.cdr.detectChanges();
      return;
    }
    gsap.registerPlugin(MotionPathPlugin);
    void this.runIntro();
  }

  ngOnDestroy(): void {
    this.killTimelines();
    this.clearSwarm();
  }

  skip(): void {
    if (this.finished) {
      return;
    }

    this.killTimelines();
    this.clearSwarm();
    this.finished = true;
    this.introComplete.emit();
    this.cdr.detectChanges();
  }

  private async runIntro(): Promise<void> {
    await this.phase0();
    await this.phase1();
    await this.phase2();
    await this.phase3();
    await this.phase4();
    await this.phase5();
    await this.phase6();
  }

  /* ------------------------------ fase 0 ------------------------------ */
  private phase0(): Promise<void> {
    this.label('fase 00 · despliegue del enjambre');

    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;

    return new Promise<void>((resolve) => {
      const tl = this.timeline({ onComplete: resolve });

      for (let i = 0; i < 28; i++) {
        const el = document.createElement('div');
        el.className = 'swarm-cursor';
        el.style.color = COLORS[i % COLORS.length];
        el.innerHTML = CURSOR_SVG;

        this.stage.appendChild(el);
        this.cursors.push({ el, x: cx, y: cy });

        gsap.set(el, {
          x: cx,
          y: cy,
          opacity: 0,
          scale: 0.3,
          transformOrigin: 'top left',
        });

        tl.to(
          el,
          {
            opacity: 0.9,
            scale: gsap.utils.random(0.5, 1),
            duration: 0.4,
            ease: 'back.out(2)',
          },
          i * 0.03
        );
      }

      tl.add(this.scatter(0.9, 0.025, 'power3.out'), 0.45);
    });
  }

  /* ------------------------------ fase 1 ------------------------------ */
  private phase1(): Promise<void> {
    this.label('fase 01 · leyendo el navbar');

    const nav = this.wf('wf-box');
    nav.style.cssText +=
      'top:0;left:0;width:100%;height:64px;display:flex;align-items:center;gap:18px;padding:0 28px;';

    const logo = document.createElement('div');
    logo.style.cssText =
      'width:120px;height:20px;border-radius:4px;background:rgba(255,255,255,.22);';

    const spacer = document.createElement('div');
    spacer.style.cssText = 'flex:1;';

    nav.append(logo, spacer);

    for (let i = 0; i < 3; i++) {
      const link = document.createElement('div');
      link.style.cssText =
        'width:60px;height:10px;border-radius:3px;background:rgba(255,255,255,.16);';
      nav.appendChild(link);
    }

    const bt = document.createElement('div');
    bt.style.cssText = 'width:100px;height:32px;border-radius:4px;border:1.5px solid rgba(100,160,255,.6);';
    nav.appendChild(bt);

    const sel = this.selectBox(0, 0);

    return new Promise<void>((resolve) => {
      const tl = this.timeline({ onComplete: resolve });

      const crew = this.cursors.slice(0, 10);
      crew.forEach((c, i) => {
        const x = 40 + ((i + 1) * (window.innerWidth - 80)) / 11;
        const y = 32 + gsap.utils.random(-10, 10);
        c.x = x;
        c.y = y;
        tl.to(c.el, { x, y, duration: 0.45, ease: 'power2.out' }, i * 0.06);
      });

      tl.to(sel, { width: '100%', height: 64, duration: 0.5, ease: 'power2.out' }, 0.15);
      tl.to(nav, { opacity: 1, duration: 0.3, ease: 'power2.out' }, '-=0.2');
      tl.to(
        sel,
        {
          opacity: 0,
          duration: 0.2,
          onComplete: () => sel.remove(),
        },
        '-=0.1'
      );

      tl.add(this.scatter(0.6, 0.02, 'power3.out', 0, 10), '+=0.05');
    });
  }

  /* ------------------------------ fase 2 ------------------------------ */
  private phase2(): Promise<void> {
    this.label('fase 02 · construyendo el hero');

    const hero = this.wf('');
    hero.style.cssText += 'left:5vw;top:18vh;width:min(560px, 62vw);display:flex;flex-direction:column;gap:14px;';

    const labelBar = document.createElement('div');
    labelBar.style.cssText =
      'width:90px;height:8px;border-radius:2px;background:rgba(255,255,255,.14);';
    hero.appendChild(labelBar);

    [100, 78].forEach((w) => {
      const bar = document.createElement('div');
      bar.style.cssText = `width:${w}%;height:52px;border-radius:3px;background:rgba(255,255,255,.18);`;
      hero.appendChild(bar);
    });

    [92, 74, 58].forEach((w) => {
      const bar = document.createElement('div');
      bar.style.cssText = `width:${w}%;height:8px;border-radius:2px;background:rgba(255,255,255,.1);`;
      hero.appendChild(bar);
    });

    const text = this.wf('');
    text.style.cssText +=
      'left:5vw;top:calc(18vh + 10px);max-width:62vw;font-family:"Playfair Display",serif;' +
      'font-size:clamp(1.5rem,2.8vw,2.5rem);line-height:1.18;letter-spacing:-.03em;color:#fff;';
    text.textContent = 'Liceo Cardenal Sancha · TecnoDigital · Explora RD';

    const sel = this.selectBox(Math.round(window.innerWidth * 0.05), Math.round(window.innerHeight * 0.18));
    sel.style.width = `${Math.min(560, window.innerWidth * 0.62)}px`;
    sel.style.height = '0px';

    return new Promise<void>((resolve) => {
      const tl = this.timeline({ onComplete: resolve });

      this.cursors.slice(5, 16).forEach((c, i) => {
        const x = window.innerWidth * 0.05 + gsap.utils.random(40, 420);
        const y = window.innerHeight * 0.18 + gsap.utils.random(60, 300);
        c.x = x;
        c.y = y;
        tl.to(c.el, { x, y, duration: 0.5, ease: 'power2.out' }, i * 0.05);
      });

      tl.to(sel, { height: 300, duration: 0.45, ease: 'power2.out' }, 0.1);
      tl.to(hero, { opacity: 1, duration: 0.3 }, '-=0.15');
      tl.to(
        sel,
        { opacity: 0, duration: 0.2, onComplete: () => sel.remove() },
        '-=0.05'
      );
      tl.to(text, { opacity: 1, duration: 0.4, ease: 'power2.out' }, '-=0.2');
      tl.add(this.scatter(0.7, 0.02, 'power3.out', 5, 16), '+=0.15');
    });
  }

  /* ------------------------------ fase 3 ------------------------------ */
  private phase3(): Promise<void> {
    this.label('fase 03 · tres secciones');

    const cardWidth = Math.min(260, (window.innerWidth - 120) / 3);
    const cardHeight = 180;
    const startX = (window.innerWidth - (cardWidth * 3 + 60)) / 2;
    const cardY = window.innerHeight * 0.55;

    const borders = [
      'rgba(33,150,243,0.5)',
      'rgba(82,183,136,0.5)',
      'rgba(244,99,30,0.5)',
    ];

    const cards: HTMLDivElement[] = [];
    const boxes: HTMLDivElement[] = [];

    for (let ci = 0; ci < 3; ci++) {
      const cx = startX + ci * (cardWidth + 30);

      const card = this.wf('wf-card');
      card.style.cssText +=
        `left:${cx}px;top:${cardY}px;width:${cardWidth}px;height:${cardHeight}px;` +
        `border-color:${borders[ci]};padding:14px;display:flex;flex-direction:column;gap:10px;`;

      const media = document.createElement('div');
      media.style.cssText =
        'height:74px;border-radius:3px;background:rgba(255,255,255,.12);';
      card.appendChild(media);

      const tail = document.createElement('div');
      tail.style.cssText = 'display:flex;align-items:center;gap:8px;';
      const pill = document.createElement('div');
      pill.style.cssText = `width:54px;height:16px;border-radius:99px;border:1px solid ${borders[ci]};`;
      tail.appendChild(pill);
      card.appendChild(tail);

      [78, 52].forEach((w) => {
        const bar = document.createElement('div');
        bar.style.cssText = `width:${w}%;height:9px;border-radius:2px;background:rgba(255,255,255,.2);`;
        card.appendChild(bar);
      });

      cards.push(card);
      boxes.push(this.selectBox(Math.round(cx), Math.round(cardY)));
    }

    return new Promise<void>((resolve) => {
      const tl = this.timeline({ onComplete: resolve });

      for (let ci = 0; ci < 3; ci++) {
        const offset = ci * 0.3;
        const crew = this.cursors.slice(ci * 4, ci * 4 + 5);

        crew.forEach((c, i) => {
          const x = startX + ci * (cardWidth + 30) + gsap.utils.random(10, cardWidth - 10);
          const y = cardY + gsap.utils.random(10, cardHeight - 10);
          c.x = x;
          c.y = y;
          tl.to(c.el, { x, y, duration: 0.45, ease: 'power2.out' }, offset + i * 0.06);
        });

        const sel = boxes[ci];
        tl.fromTo(
          sel,
          { width: 0, height: 0 },
          { width: cardWidth, height: cardHeight, duration: 0.4, ease: 'power2.out' },
          offset + 0.05
        );
        tl.to(cards[ci], { opacity: 1, duration: 0.3 }, offset + 0.35);
        tl.to(
          sel,
          { opacity: 0, duration: 0.2, onComplete: () => sel.remove() },
          offset + 0.45
        );
      }

      tl.add(this.scatter(0.7, 0.02, 'power3.out', 0, 12), '+=0.2');
    });
  }

  /* ------------------------------ fase 4 ------------------------------ */
  private phase4(): Promise<void> {
    this.label('fase 04 · líneas guía');

    const rows = [0.16, 0.5, 0.88].map((p) => Math.round(window.innerHeight * p));
    const lines = rows.map((y) => {
      const line = this.wf('wf-line');
      line.style.cssText += `left:0;top:${y}px;width:100vw;transform-origin:left center;`;
      return line;
    });

    return new Promise<void>((resolve) => {
      const tl = this.timeline({ onComplete: resolve });

      lines.forEach((line, i) => {
        const c = this.cursors[i * 3] ?? this.cursors[i];
        const start = i * 0.12;

        gsap.set(line, { scaleX: 0, opacity: 0.3 });

        if (c) {
          gsap.set(c.el, { x: 0, y: rows[i], opacity: 0.9 });
          tl.to(c.el, { x: window.innerWidth, duration: 0.8, ease: 'power1.inOut' }, start);
        }

        tl.to(line, { scaleX: 1, duration: 0.8, ease: 'power1.inOut' }, start);
      });
    });
  }

  /* ------------------------------ fase 5 ------------------------------ */
  private phase5(): Promise<void> {
    this.label('fase 05 · colapso');

    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;

    return new Promise<void>((resolve) => {
      const tl = this.timeline({ onComplete: resolve });

      tl.to(
        this.wfEls,
        { opacity: 0, stagger: 0.03, duration: 0.6, ease: 'power2.in' },
        0
      );

      this.cursors.forEach((c, i) => {
        const angle = Math.atan2(c.y - cy, c.x - cx) + Math.PI / 3;
        const midX = cx + Math.cos(angle) * 120;
        const midY = cy + Math.sin(angle) * 120;

        tl.to(
          c.el,
          {
            motionPath: {
              path: [
                { x: c.x, y: c.y },
                { x: midX, y: midY },
                { x: cx, y: cy },
              ],
              curviness: 1,
            },
            duration: 1.4,
            ease: 'power2.inOut',
          },
          i * 0.04
        );
      });

      tl.to(
        this.cursors.map((c) => c.el),
        { scale: 0.1, opacity: 0, duration: 0.5, stagger: 0.02, ease: 'power2.in' },
        1.05
      );
    });
  }

  /* ------------------------------ fase 6 ------------------------------ */
  private phase6(): Promise<void> {
    this.label('fase 06 · entrar');

    const reveal = document.createElement('div');
    reveal.className = 'intro-reveal';
    reveal.style.cssText =
      'position:fixed;inset:0;z-index:500;background:#050505;display:flex;flex-direction:column;' +
      'align-items:center;justify-content:center;gap:1.6rem;';

    const title = document.createElement('h1');
    title.innerHTML = 'Praticas <span class="grad">D. Félix</span>';

    const sub = document.createElement('p');
    sub.textContent = 'tres secciones · angular + gsap';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Entrar →';
    btn.className = 'intro-enter';

    reveal.append(title, sub, btn);
    this.stage.appendChild(reveal);

    btn.addEventListener('click', () => {
      gsap.to(reveal, {
        opacity: 0,
        scale: 1.05,
        duration: 0.4,
        ease: 'power2.in',
        onComplete: () => {
          reveal.remove();
          this.finished = true;
          this.introComplete.emit();
          this.cdr.detectChanges();
        },
      });
    });

    return new Promise<void>((resolve) => {
      this.timeline({ onComplete: resolve })
        .fromTo(
          [title, sub, btn],
          { y: 40, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7, stagger: 0.15, ease: 'power3.out' }
        );
    });
  }

  /* ------------------------------ helpers ------------------------------ */
  /** Crea una timeline de la intro y la registra para poder matarla al salir. */
  private timeline(vars?: gsap.TimelineVars): gsap.core.Timeline {
    const tl = gsap.timeline(vars);
    this.timelines.push(tl);
    return tl;
  }

  /** Detiene solo las timelines y tweens de esta intro. */
  private killTimelines(): void {
    this.timelines.forEach((tl) => tl.kill());
    this.timelines.length = 0;
    if (this.stage) {
      gsap.killTweensOf(this.stage.querySelectorAll('*'));
    }
  }

  private wf(extraClass: string): HTMLDivElement {
    const el = document.createElement('div');
    el.className = `wf-element ${extraClass}`.trim();
    this.wfEls.push(el);
    this.stage.appendChild(el);
    return el;
  }

  private selectBox(x: number, y: number): HTMLDivElement {
    const el = document.createElement('div');
    el.className = 'select-box';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.width = '0px';
    el.style.height = '0px';
    this.stage.appendChild(el);
    return el;
  }

  private scatter(
    duration: number,
    stagger: number,
    ease: string,
    from = 0,
    to = this.cursors.length
  ): gsap.core.Timeline {
    const tl = this.timeline();

    this.cursors.slice(from, to).forEach((c, i) => {
      const x = gsap.utils.random(40, window.innerWidth - 40);
      const y = gsap.utils.random(40, window.innerHeight - 40);
      c.x = x;
      c.y = y;
      tl.to(c.el, { x, y, duration, ease, overwrite: 'auto' }, i * stagger);
    });

    return tl;
  }

  private label(text: string): void {
    this.phaseText = text;
    this.cdr.detectChanges();
  }

  private clearSwarm(): void {
    this.wfEls.forEach((el) => el.remove());
    this.wfEls = [];
    this.cursors.forEach((c) => c.el.remove());
    this.cursors = [];
    this.stage?.querySelectorAll('.select-box, .intro-reveal').forEach((el) => el.remove());
  }
}
