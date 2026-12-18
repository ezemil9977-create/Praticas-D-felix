import gsap from 'gsap';
import type { PerfTier } from '../core/perf-tier';

/**
 * Portal de luz de Atlas de Luz (misión dic. 2026).
 *
 * Capa de interfaz, no un motor: usa el DOM, SVG y la línea de tiempo GSAP
 * que ya existe. El canvas WebGL sigue siendo único y sigue debajo del vídeo;
 * aquí no se crea otro renderer, otro bucle ni otro ticker.
 *
 * Motivo de esta elección: el arranque HLS (C-01) no tolera que el canvas
 * pinte durante la decodificación. El portal debe verse ANTES de que el
 * vídeo tenga datos, así que se dibuja con DOM/SVG. La luz ambiental sigue
 * siendo el pase WebGL existente.
 *
 * Identidad: «Brújula de Luz» — núcleo blanco, energía dorada, anillos
 * concéntricos, arcos orbitales, rayos, partículas con paralaje y un borde
 * orgánico. Sin glifos ni recursos copiados de ninguna obra.
 */

export interface PortalProfile {
  /** Partículas de polvo. */
  particles: number;
  /** Rayos radiales. */
  rays: number;
  /** Anillos concéntricos (3 en T0/T1, 2 en T2/T3). */
  rings: number;
  /** Duración del prólogo en segundos. */
  intro: number;
}

export function portalProfile(tier: PerfTier): PortalProfile {
  if (tier === 'T0') return { particles: 150, rays: 84, rings: 3, intro: 2.15 };
  if (tier === 'T1') return { particles: 110, rays: 64, rings: 3, intro: 2.15 };
  if (tier === 'T2') return { particles: 56, rays: 36, rings: 2, intro: 2.05 };
  return { particles: 26, rays: 20, rings: 2, intro: 1.9 };
}

export interface PortalOptions {
  tier: PerfTier;
  reducedMotion?: boolean;
  posterUrl?: string;
  /** Rect de la ventana de origen, en coordenadas de viewport. */
  origin?: DOMRect | null;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const RIG_SIZE = 420;

type El = HTMLElement;

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag) as SVGElementTagNameMap[K];
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function el(tag: string, className: string, css = ''): El {
  const node = document.createElement(tag);
  node.className = className;
  if (css) node.style.cssText = css;
  return node;
}

export class PortalOverlay {
  private readonly root: El;
  private readonly veil: El;
  private readonly rig: El;
  private readonly seal: SVGSVGElement;
  private readonly core: El;
  private readonly windowEl: El | null;
  private readonly particles: El;
  private readonly aperture: El;

  private readonly ringGroups: SVGGElement[] = [];
  private readonly particleEls: El[] = [];
  private readonly spinTweens: gsap.core.Tween[] = [];

  private intro: gsap.core.Timeline | null = null;
  private revealTl: gsap.core.Timeline | null = null;
  private closeTl: gsap.core.Timeline | null = null;
  private energyTl: gsap.core.Timeline | null = null;
  private closing = false;
  private disposed = false;

  private readonly clip = { s: 0 };
  /** Silueta irregular (explosión asimétrica) en coordenadas normalizadas [-1,1]. */
  private readonly burst: [number, number][];

  private makeBurst(): [number, number][] {
    const pts: [number, number][] = [];
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      // Radio irregular: puntas largas y cortas alternadas con variación.
      const base = 0.78 + (i % 3 === 0 ? 0.22 : i % 5 === 0 ? -0.12 : 0.05);
      const jitter = ((i * 37) % 100) / 1000;
      const r = Math.max(0.62, Math.min(1, base + jitter));
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return pts;
  }

  constructor(
    private readonly frame: HTMLElement,
    private readonly video: HTMLVideoElement,
    private readonly opts: PortalOptions
  ) {
    const profile = portalProfile(opts.tier);
    this.burst = this.makeBurst();

    this.root = el('div', 'portal', 'display:none;opacity:0;');
    this.root.setAttribute('aria-hidden', 'true');
    this.veil = el('div', 'portal-veil');
    this.rig = el('div', 'portal-rig', `--rig-scale:0.7;left:50%;top:50%;`);
    this.core = el('div', 'portal-core');
    this.aperture = el('div', 'portal-aperture');
    this.particles = el('div', 'portal-particles');

    this.seal = svg('svg', {
      class: 'portal-seal',
      viewBox: '-170 -170 340 340',
      'aria-hidden': 'true',
      focusable: 'false',
    });

    // Rayos radiales.
    const rays = svg('g', { class: 'portal-rays', opacity: 0 });
    for (let i = 0; i < profile.rays; i++) {
      const a = (i / profile.rays) * Math.PI * 2 + (i % 3) * 0.06;
      const len = 18 + ((i * 37) % 47);
      rays.appendChild(
        svg('line', {
          x1: Math.cos(a) * 116,
          y1: Math.sin(a) * 116,
          x2: Math.cos(a) * (116 + len),
          y2: Math.sin(a) * (116 + len),
          stroke: '#e8c88a',
          'stroke-width': 0.8 + (i % 4) * 0.25,
          'stroke-linecap': 'round',
          opacity: 0.35 + ((i * 17) % 40) / 100,
        })
      );
    }
    this.seal.appendChild(rays);

    // Nodos orbitales con estela.
    if (opts.tier !== 'T3') {
      const nodes = svg('g', { class: 'portal-nodes' });
      for (let i = 0; i < 3; i++) {
        nodes.appendChild(svg('circle', { r: 2.6 - i * 0.45, fill: '#fff6df', opacity: 0.9 }));
        nodes.appendChild(svg('circle', { r: 6 - i, fill: '#d4a857', opacity: 0.16 }));
      }
      this.seal.appendChild(nodes);
    }

    // Contorno irregular (explosión) que enmarca el portal.
    const burstD = this.burst
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${(x * 150).toFixed(1)} ${(y * 150).toFixed(1)}`)
      .join(' ') + ' Z';
    const burstOutline = svg('path', {
      d: burstD,
      fill: 'none',
      stroke: '#39D6D0',
      'stroke-width': 1.6,
      opacity: 0.85,
      class: 'portal-burst-outline',
    });
    this.seal.appendChild(burstOutline);

    this.rig.appendChild(this.seal);

    if (opts.posterUrl) {
      const win = el(
        'div',
        'portal-window',
        `background-image:url('${opts.posterUrl.replace(/'/g, "\\'")}')`
      );
      this.windowEl = win;
      this.rig.appendChild(win);
    } else {
      this.windowEl = null;
    }

    this.rig.appendChild(this.core);

    // Partículas: posición determinista, sin azar entre aperturas.
    for (let i = 0; i < profile.particles; i++) {
      const a = (i * 2.399963) % (Math.PI * 2);
      const d = 70 + ((i * 53) % 150);
      const size = 1 + ((i * 13) % 22) / 10;
      const p = el(
        'span',
        'portal-particle',
        `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;` +
          `--to-x:${Math.cos(a) * (d * 1.85)}px;--to-y:${Math.sin(a) * (d * 1.85)}px;` +
          `width:${size}px;height:${size}px;--d:${(i % 11) / 10};`
      );
      this.particles.appendChild(p);
      this.particleEls.push(p);
    }
    this.rig.appendChild(this.particles);
    this.root.appendChild(this.veil);
    this.root.appendChild(this.rig);
    this.root.appendChild(this.aperture);
    this.frame.appendChild(this.root);
  }

  private arcPath(radius: number, start: number, end: number): string {
    const x1 = Math.cos(start) * radius;
    const y1 = Math.sin(start) * radius;
    const x2 = Math.cos(end) * radius;
    const y2 = Math.sin(end) * radius;
    const large = end - start > Math.PI ? 1 : 0;
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  }

  private originPoint(): { x: number; y: number; scale: number } {
    const origin = this.opts.origin;
    const rect = this.frame.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (!origin || origin.width < 8) return { x: cx, y: cy, scale: 1 };
    return {
      x: origin.left + origin.width / 2,
      y: origin.top + origin.height / 2,
      scale: Math.max(0.42, Math.min(1, origin.width / RIG_SIZE)),
    };
  }

  /** Prólogo: núcleo, sello y manifestación. Llama a `onBurst` al final. */
  playIntro(onBurst: () => void): void {
    if (this.disposed || this.opts.reducedMotion) {
      onBurst();
      return;
    }
    this.closing = false;
    this.root.style.display = 'block';
    gsap.set(this.root, { opacity: 1 });
    this.clip.s = 0;
    this.applyClip();
    const { x, y, scale } = this.originPoint();
    gsap.set(this.rig, { left: x, top: y, '--rig-scale': scale });
    gsap.set(this.veil, { opacity: 0 });
    gsap.set(this.core, { scale: 0.1, opacity: 0 });
    gsap.set(this.seal, { scale: 0.86, opacity: 0 });
    gsap.set(this.windowEl || [], { opacity: 1, scale: 1 });
    const center = this.frame.getBoundingClientRect();

    const spins = [26, -34, 19];
    this.ringGroups.forEach((group, i) => {
      this.spinTweens.push(
        gsap.to(group, {
          rotation: 360,
          duration: Math.abs(spins[i] ?? 26),
          repeat: -1,
          ease: 'none',
          svgOrigin: '0 0',
          ...(spins[i] < 0 ? { rotation: -360 } : {}),
        })
      );
    });

    const tl = gsap.timeline();
    // Fase 1: la ventana se concentra; el núcleo nace.
    tl.to(this.veil, { opacity: 0.62, duration: 0.4, ease: 'power2.out' }, 0)
      .to(
        this.rig,
        {
          left: center.left + center.width / 2,
          top: center.top + center.height / 2,
          '--rig-scale': 1,
          duration: 0.85,
          ease: 'power3.inOut',
        },
        0
      )
      .to(this.windowEl ?? [], { opacity: 0.25, scale: 0.55, duration: 0.55, ease: 'power2.in' }, 0.2)
      .to(this.core, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2.2)' }, 0.15)
      // Fase 2: el sello.
      .to(this.seal, { opacity: 1, scale: 1, duration: 0.6, ease: 'power2.out' }, 0.38)
      .fromTo(
        this.particleEls,
        { x: 0, y: 0, opacity: 0 },
        {
          x: (i: number) => Number(this.particleEls[i].style.getPropertyValue('--dx').replace('px', '')),
          y: (i: number) => Number(this.particleEls[i].style.getPropertyValue('--dy').replace('px', '')),
          opacity: 0.85,
          duration: 0.9,
          stagger: { each: 0.004, from: 'random' },
          ease: 'power2.out',
        },
        0.2
      );

    // Fase 3: manifestación radial.
    const rays = this.seal.querySelector('.portal-rays');
    tl.fromTo(
      rays,
      { opacity: 0, scale: 0.72 },
      { opacity: 1, scale: 1.12, duration: 0.55, ease: 'power2.out' },
      1.25
    )
      .to(this.rig, { scale: 1.06, duration: 0.55, ease: 'power2.out' }, 1.25)
      .to(
        this.particleEls,
        {
          x: (i: number) => Number(this.particleEls[i].style.getPropertyValue('--to-x').replace('px', '')),
          y: (i: number) => Number(this.particleEls[i].style.getPropertyValue('--to-y').replace('px', '')),
          opacity: 0,
          duration: 0.95,
          stagger: { each: 0.002, from: 'center' },
          ease: 'power2.in',
        },
        1.3
      )
      .call(onBurst, [], 2.02);

    this.intro = tl;
  }

  /** Revelación del vídeo real dentro de la ventana circular persistente. */
  beginReveal(onDone: () => void): void {
    if (this.disposed) return;
    this.root.style.display = 'block';
    gsap.set(this.root, { opacity: 1 });
    this.stopSpin();
    this.intro?.kill();
    this.intro = null;
    // La máscara irregular cubre casi todo el visor; la silueta permanece
    // durante toda la reproducción (Portal de Ruptura).
    const rect = this.frame.getBoundingClientRect();
    const size = Math.max(220, Math.min(rect.width, rect.height) * 0.88);
    this.rig.style.setProperty('--rig-scale', String(Math.max(1, size / 210)));
    this.clip.s = 0;
    this.applyClip();
    this.aperture.style.opacity = '1';

    const reduced = !!this.opts.reducedMotion;
    const dur = reduced ? 0 : 1.1;
    const tl = gsap.timeline({ onComplete: () => { this.startEnergy(); onDone(); } });
    tl.to(
      this.clip,
      {
        s: 1,
        duration: dur || 0.01,
        ease: 'power2.inOut',
        onUpdate: () => this.applyClip(),
      },
      0
    )
      .to(this.core, { scale: 2.2, opacity: 0, duration: reduced ? 0.01 : 0.6, ease: 'power2.in' }, 0)
      .to(this.windowEl ?? [], { opacity: 0, duration: reduced ? 0.01 : 0.3 }, 0)
      .to(this.veil, { opacity: 0, duration: reduced ? 0.01 : 0.6, ease: 'power2.inOut' }, 0.1)
      // El sello (contorno completo) permanece visible como borde luminoso.
      .to(this.seal, { scale: 1.05, opacity: 0.92, duration: reduced ? 0.01 : 0.6, ease: 'power2.out' }, 0.1)
      .to(this.rig, { opacity: 1, duration: reduced ? 0.01 : 0.3 }, 0);
    this.revealTl = tl;
  }

  private burstPolygon(s: number): string {
    const sc = Math.max(0.001, Math.min(1, s));
    const pts = this.burst.map(([x, y]) => `${(50 + x * sc * 46).toFixed(2)}% ${(50 + y * sc * 46).toFixed(2)}%`).join(', ');
    return `polygon(${pts})`;
  }

  private applyClip(): void {
    const poly = this.burstPolygon(this.clip.s);
    this.video.style.clipPath = poly;
    this.aperture.style.clipPath = poly;
  }

  /** Reaplica la máscara irregular persistente (regresión de portal). */
  refreshMask(): void {
    if (this.disposed) return;
    this.applyClip();
  }

  /** Regreso: el paisaje se recoge y el portal se cierra (inverso). */
  close(onDone: () => void): void {
    if (this.disposed) {
      onDone();
      return;
    }
    this.closing = true;
    this.stopEnergy();
    this.stopSpin();
    this.intro?.kill();
    this.revealTl?.kill();
    this.closeTl?.kill();
    this.root.style.display = 'block';
    gsap.set(this.root, { opacity: 1 });
    const current = this.clip.s || 1;
    gsap.set(this.video, { clipPath: this.burstPolygon(current) });
    this.aperture.style.opacity = '1';
    gsap.set(this.rig, { opacity: 1, scale: 1 });
    gsap.set(this.seal, { opacity: 0.9, scale: 1.05 });
    gsap.set(this.core, { opacity: 0, scale: 2 });

    const tl = gsap.timeline({ onComplete: onDone });
    tl.to(
      this.clip,
      {
        s: 0,
        duration: 0.9,
        ease: 'power2.inOut',
        onUpdate: () => this.applyClip(),
      },
      0
    )
      .fromTo(this.veil, { opacity: 0 }, { opacity: 0.6, duration: 0.4, ease: 'power2.out' }, 0)
      .fromTo(this.seal, { opacity: 0.9, scale: 1.05 }, { opacity: 0, scale: 0.85, duration: 0.8 }, 0.05)
      .fromTo(this.core, { opacity: 0, scale: 2 }, { opacity: 1, scale: 0.5, duration: 0.5 }, 0.2)
      .to(this.aperture, { opacity: 0, duration: 0.3 }, 0.7)
      .to(this.rig, { opacity: 0, duration: 0.35, ease: 'power2.in' }, 1.1)
      .to(this.root, { opacity: 0, duration: 0.3 }, 1.35)
      .call(() => {
        this.video.style.clipPath = '';
        this.root.style.display = 'none';
        gsap.set(this.root, { opacity: 0 });
      }, [], 1.6);
    this.closeTl = tl;
  }

  /** Pulso energético persistente del contorno mientras el vídeo se reproduce. */
  private startEnergy(): void {
    this.stopEnergy();
    if (this.opts.reducedMotion) return;
    this.energyTl = gsap.timeline({ repeat: -1, yoyo: true });
    this.energyTl.to(this.aperture, { opacity: 0.68, scale: 1.015, duration: 3.2, ease: 'sine.inOut' }, 0)
      .to(this.seal, { opacity: 0.74, scale: 1.012, duration: 3.2, ease: 'sine.inOut' }, 0);
  }

  private stopEnergy(): void {
    this.energyTl?.kill();
    this.energyTl = null;
  }

  /** Detiene giros y animaciones; deja el DOM limpio. */
  destroy(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopSpin();
    this.stopEnergy();
    this.intro?.kill();
    this.revealTl?.kill();
    this.closeTl?.kill();
    this.intro = null;
    this.revealTl = null;
    this.closeTl = null;
    this.energyTl = null;
    try {
      this.video.style.clipPath = '';
    } catch {
      /* elemento ya retirado */
    }
    this.root.remove();
  }

  get isClosing(): boolean {
    return this.closing;
  }

  private stopSpin(): void {
    for (const t of this.spinTweens) t.kill();
    this.spinTweens.length = 0;
  }
}
