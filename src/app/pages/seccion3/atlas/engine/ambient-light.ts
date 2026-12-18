import {
  CanvasTexture,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  UnsignedByteType,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import type { PerfTier } from '../core/perf-tier';
import type { ResourceRegistry } from './resource-registry';
import type { Rgb } from './ambient-palette';

/**
 * Iluminación ambiental del visor inmersivo (propuesta de dic. 2026).
 *
 * Una sola pasada dentro del renderer y del bucle existentes:
 *   vídeo → canvas reducido (sin leer píxeles) → mezcla temporal →
 *   desenfoque separable → composición a pantalla completa.
 *
 * No usa `getImageData` ni `readPixels`. La textura que sube a la GPU mide
 * como mucho 192×108, no el fotograma completo.
 */

const QUAD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** Mezcla el fotograma nuevo con el anterior: sin parpadeos ni destellos. */
const MIX_FRAGMENT = /* glsl */ `
  uniform sampler2D tCurrent;
  uniform sampler2D tPrevious;
  uniform float uSmooth;
  varying vec2 vUv;
  void main() {
    vec3 cur = texture2D(tCurrent, vUv).rgb;
    vec3 prev = texture2D(tPrevious, vUv).rgb;
    gl_FragColor = vec4(mix(prev, cur, clamp(uSmooth, 0.0, 1.0)), 1.0);
  }
`;

/** Desenfoque separable de 5 muestras; a 160×90 ya deja una mancha suave. */
const BLUR_FRAGMENT = /* glsl */ `
  uniform sampler2D tSrc;
  uniform vec2 uTexel;
  uniform vec2 uDir;
  varying vec2 vUv;
  void main() {
    vec2 o = uDir * uTexel;
    vec3 c = texture2D(tSrc, vUv).rgb * 0.4026;
    c += texture2D(tSrc, vUv + o * 1.3846).rgb * 0.2442;
    c += texture2D(tSrc, vUv - o * 1.3846).rgb * 0.2442;
    c += texture2D(tSrc, vUv + o * 3.2308).rgb * 0.0545;
    c += texture2D(tSrc, vUv - o * 3.2308).rgb * 0.0545;
    gl_FragColor = vec4(c, 1.0);
  }
`;

/**
 * Composición final v2: extensión del borde, reflejo, separación de brillos,
 * adaptación nocturna, caída hacia el marco y grano. Debajo del vídeo nítido.
 *
 * El canvas ocupa la pantalla; el vídeo se pinta con `contain` encima.
 * `uFrame` es el rect del vídeo en UV, así que la luz sabe qué zona es
 * «marco» y puede continuar el color del borde en lugar de estirar el
 * promedio de toda la imagen.
 */
const COMPOSITE_FRAGMENT = /* glsl */ `
  uniform sampler2D tWide;
  uniform sampler2D tTight;
  uniform vec4 uFrame;
  uniform float uTime;
  uniform float uIntensity;
  uniform float uSaturation;
  uniform float uDiffusion;
  uniform vec3 uEdgeTop;
  uniform vec3 uEdgeBottom;
  uniform vec3 uEdgeLeft;
  uniform vec3 uEdgeRight;
  uniform float uOpacity;
  varying vec2 vUv;

  float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 uv = vUv;
    vec2 f0 = uFrame.xy;
    vec2 f1 = f0 + uFrame.zw;

    // Distancia al marco: 0 dentro, positiva fuera.
    vec2 d = max(f0 - uv, uv - f1);
    float outside = max(d.x, d.y);

    // Extensión: se refleja la UV en el borde del vídeo. El cielo sigue
    // siendo cielo y el suelo sigue siendo suelo.
    vec2 m = uv;
    if (uv.x < f0.x) m.x = 2.0 * f0.x - uv.x;
    if (uv.x > f1.x) m.x = 2.0 * f1.x - uv.x;
    if (uv.y < f0.y) m.y = 2.0 * f0.y - uv.y;
    if (uv.y > f1.y) m.y = 2.0 * f1.y - uv.y;
    m = clamp(m, vec2(0.002), vec2(0.998));

    vec3 wide = texture2D(tWide, m).rgb;
    vec3 tight = texture2D(tTight, m).rgb;

    // Reflejo especular bajo el vídeo.
    vec2 ruv = vec2(m.x, 2.0 * f1.y - uv.y);
    ruv = clamp(ruv, vec2(0.002), vec2(0.998));
    vec3 refl = texture2D(tWide, ruv).rgb;
    float below = smoothstep(0.0, 0.24, uv.y - f1.y);
    wide = mix(wide, refl, below * 0.32);

    // Separación de brillos: la luz alta se suma con más detalle.
    float hi = smoothstep(0.55, 0.95, luma(tight));
    vec3 c = wide + tight * hi * 0.5;

    float l = luma(c);
    c = mix(vec3(l), c, uSaturation);

    // Escenas oscuras: se levanta el negro y se protege el croma.
    float night = 1.0 - smoothstep(0.035, 0.30, l);
    c += night * vec3(0.016, 0.021, 0.034) * (1.0 - l);

    // Hombro filmico: nunca se lava ni compite con el vídeo.
    c = c / (1.0 + c * 0.38);

    // Derrame: más luz junto al marco, caída suave hacia el borde. La
    // difusión exterior controla la amplitud del halo.
    float spill = exp(-max(0.0, outside) * mix(12.0, 2.5, uDiffusion));
    float rim = exp(-abs(outside) * 46.0);
    float gain = (0.30 + 0.70 * spill) * (uIntensity * 1.6) * clamp(uOpacity, 0.0, 1.0);
    c *= gain;
    c += tight * rim * 0.10 * uIntensity * clamp(uOpacity, 0.0, 1.0);

    // Viñeta de pantalla.
    float dv = distance(uv, vec2(0.5));
    c *= 1.0 - smoothstep(0.55, 1.0, dv) * 0.30;

    // Grano de 1 LSB: rompe bandas en degradados grandes.
    c += (hash12(gl_FragCoord.xy + vec2(uTime * 37.0, uTime * 17.0)) - 0.5) / 255.0;

    gl_FragColor = vec4(c, 1.0);
  }
`;

export interface AmbientParams {
  /** 0–100 en la interfaz. */
  intensity: number;
  /** 0–100; más desenfoque, menos detalle reconocible. */
  blur: number;
  /** 0–150 %. */
  saturation: number;
  /** 0–100; difusión exterior de la luz. */
  diffusion: number;
}

export const AMBIENT_DEFAULTS: AmbientParams = {
  intensity: 55,
  blur: 72,
  saturation: 115,
  diffusion: 60,
};

/** Resolución de análisis por perfil: nunca el fotograma completo. */
export function ambientSampleSize(tier: PerfTier): { width: number; height: number } {
  if (tier === 'T0') return { width: 192, height: 108 };
  if (tier === 'T2') return { width: 128, height: 72 };
  return { width: 160, height: 90 };
}

/** Intervalo mínimo entre muestras; 0 = sin análisis (T3 usa el póster). */
export function ambientFrameIntervalMs(tier: PerfTier): number {
  if (tier === 'T0') return 0;
  if (tier === 'T1') return 1000 / 30;
  if (tier === 'T2') return 1000 / 15;
  return 0;
}

/**
 * Rect del vídeo (`object-fit: contain`) dentro del canvas, en UV.
 * Puro y exportado para pruebas. Si aún no hay tamaño, cubre todo.
 */
export function videoFrameUv(
  canvasWidth: number,
  canvasHeight: number,
  videoWidth: number,
  videoHeight: number
): { x: number; y: number; w: number; h: number } {
  if (!(canvasWidth > 0) || !(canvasHeight > 0) || !(videoWidth > 0) || !(videoHeight > 0)) {
    return { x: 0, y: 0, w: 1, h: 1 };
  }
  const canvasAspect = canvasWidth / canvasHeight;
  const videoAspect = videoWidth / videoHeight;
  let w = 1;
  let h = 1;
  if (videoAspect > canvasAspect) {
    h = canvasAspect / videoAspect;
  } else {
    w = videoAspect / canvasAspect;
  }
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

/**
 * Muestrea las cuatro bandas de borde de un fotograma reducido.
 * Devuelve el color medio de las franjas superior, inferior, izquierda y
 * derecha, conservando las diferencias cromáticas entre bordes.
 */
export function sampleEdgeColors(
  data: ArrayLike<number>,
  width: number,
  height: number,
  strip = 0.12
): { top: Rgb; bottom: Rgb; left: Rgb; right: Rgb } {
  const empty: Rgb = { r: 0, g: 0, b: 0 };
  if (!width || !height || !data || data.length < width * height * 4) {
    return { top: empty, bottom: empty, left: empty, right: empty };
  }
  const avg = (x0: number, y0: number, x1: number, y1: number): Rgb => {
    let r = 0, g = 0, b = 0, n = 0;
    const xi0 = Math.max(0, Math.floor(x0));
    const yi0 = Math.max(0, Math.floor(y0));
    const xi1 = Math.min(width, Math.ceil(x1));
    const yi1 = Math.min(height, Math.ceil(y1));
    for (let y = yi0; y < yi1; y++) {
      for (let x = xi0; x < xi1; x++) {
        const i = (y * width + x) * 4;
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
        n++;
      }
    }
    if (n === 0) return empty;
    return { r: r / n, g: g / n, b: b / n };
  };
  const sh = Math.max(1, Math.floor(height * strip));
  const sw = Math.max(1, Math.floor(width * strip));
  return {
    top: avg(0, 0, width, sh),
    bottom: avg(0, height - sh, width, height),
    left: avg(0, 0, sw, height),
    right: avg(width - sw, 0, width, height),
  };
}

/** Normaliza los controles a sus rangos reales. */
export function clampAmbientParams(input: Partial<AmbientParams>): AmbientParams {
  const clamp = (v: unknown, lo: number, hi: number, fallback: number): number => {
    const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
    return Math.min(hi, Math.max(lo, n));
  };
  return {
    intensity: clamp(input.intensity, 0, 100, AMBIENT_DEFAULTS.intensity),
    blur: clamp(input.blur, 0, 100, AMBIENT_DEFAULTS.blur),
    saturation: clamp(input.saturation, 0, 150, AMBIENT_DEFAULTS.saturation),
    diffusion: clamp(input.diffusion, 0, 100, AMBIENT_DEFAULTS.diffusion),
  };
}

export interface AmbientOptions {
  tier: PerfTier;
  reducedMotion?: boolean;
  params?: Partial<AmbientParams>;
}

export class AmbientLightPass {
  private readonly renderer: WebGLRenderer;
  private readonly video: HTMLVideoElement;
  private readonly sample: { width: number; height: number };
  private readonly intervalMs: number;

  private readonly source: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D | null;
  private readonly sourceTexture: CanvasTexture;

  private readonly quadScene = new Scene();
  private readonly quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad: Mesh;
  private readonly geometry: PlaneGeometry;

  private readonly mixMat: ShaderMaterial;
  private readonly blurMat: ShaderMaterial;
  private readonly compositeMat: ShaderMaterial;
  private readonly frameUv = new Vector4(0, 0, 1, 1);

  private readonly histA: WebGLRenderTarget;
  private readonly histB: WebGLRenderTarget;
  private readonly blurA: WebGLRenderTarget;
  private readonly blurB: WebGLRenderTarget;

  private params = { ...AMBIENT_DEFAULTS };
  private needsRedraw = true;
  private reducedMotion = false;
  private edgeTop: Rgb = { r: 0, g: 0, b: 0 };
  private edgeBottom: Rgb = { r: 0, g: 0, b: 0 };
  private edgeLeft: Rgb = { r: 0, g: 0, b: 0 };
  private edgeRight: Rgb = { r: 0, g: 0, b: 0 };
  private prevTarget: WebGLRenderTarget;
  private currTarget: WebGLRenderTarget;
  private opacity = 0;
  private width = 1;
  private height = 1;
  private lastSampleMs = -Infinity;
  private lastFrameMs = 0;
  private disposed = false;

  constructor(
    renderer: WebGLRenderer,
    registry: ResourceRegistry,
    video: HTMLVideoElement,
    opts: AmbientOptions
  ) {
    this.renderer = renderer;
    this.video = video;
    this.sample = ambientSampleSize(opts.tier);
    this.reducedMotion = !!opts.reducedMotion;
    this.intervalMs = this.reducedMotion ? Infinity : ambientFrameIntervalMs(opts.tier);
    this.params = clampAmbientParams(opts.params ?? {});

    this.source = document.createElement('canvas');
    this.source.width = this.sample.width;
    this.source.height = this.sample.height;
    this.context = this.source.getContext('2d', { alpha: false, willReadFrequently: false });
    this.sourceTexture = new CanvasTexture(this.source);
    this.sourceTexture.colorSpace = SRGBColorSpace;
    this.sourceTexture.minFilter = LinearFilter;
    this.sourceTexture.magFilter = LinearFilter;
    this.sourceTexture.generateMipmaps = false;

    const target = (): WebGLRenderTarget =>
      new WebGLRenderTarget(this.sample.width, this.sample.height, {
        type: UnsignedByteType,
        format: RGBAFormat,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
      });
    this.histA = target();
    this.histB = target();
    this.prevTarget = this.histA;
    this.currTarget = this.histB;
    this.blurA = target();
    this.blurB = target();

    this.geometry = registry.track(new PlaneGeometry(2, 2));

    this.mixMat = registry.track(
      new ShaderMaterial({
        uniforms: {
          tCurrent: { value: this.sourceTexture },
          tPrevious: { value: this.histA.texture },
          uSmooth: { value: 1 },
        },
        vertexShader: QUAD_VERTEX,
        fragmentShader: MIX_FRAGMENT,
        depthTest: false,
        depthWrite: false,
      })
    );
    this.blurMat = registry.track(
      new ShaderMaterial({
        uniforms: {
          tSrc: { value: null },
          uTexel: { value: { x: 1 / this.sample.width, y: 1 / this.sample.height } },
          uDir: { value: { x: 1, y: 0 } },
        },
        vertexShader: QUAD_VERTEX,
        fragmentShader: BLUR_FRAGMENT,
        depthTest: false,
        depthWrite: false,
      })
    );
    this.compositeMat = registry.track(
      new ShaderMaterial({
        uniforms: {
          tWide: { value: this.blurB.texture },
          tTight: { value: this.currTarget.texture },
          uFrame: { value: this.frameUv },
          uTime: { value: 0 },
          uIntensity: { value: this.params.intensity / 100 },
          uSaturation: { value: this.params.saturation / 100 },
          uDiffusion: { value: this.params.diffusion / 100 },
          uEdgeTop: { value: [0, 0, 0] },
          uEdgeBottom: { value: [0, 0, 0] },
          uEdgeLeft: { value: [0, 0, 0] },
          uEdgeRight: { value: [0, 0, 0] },
          uOpacity: { value: 0 },
        },
        vertexShader: QUAD_VERTEX,
        fragmentShader: COMPOSITE_FRAGMENT,
        depthTest: false,
        depthWrite: false,
      })
    );
    this.compositeMat.uniforms['uSaturation'].value = this.params.saturation / 100;

    this.quad = new Mesh(this.geometry, this.compositeMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    // El desenfoque real depende del tamaño de la muestra: a más píxeles,
    // más radio en texels para lograr la misma mancha.
  }

  /** Tamaño del buffer de dibujo (píxeles físicos). */
  setSize(width: number, height: number): void {
    if (this.disposed) return;
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
  }

  setParams(input: Partial<AmbientParams>): void {
    this.params = clampAmbientParams({ ...this.params, ...input });
    this.compositeMat.uniforms['uIntensity'].value = this.params.intensity / 100;
    this.compositeMat.uniforms['uSaturation'].value = this.params.saturation / 100;
    this.compositeMat.uniforms['uDiffusion'].value = this.params.diffusion / 100;
    this.needsRedraw = true;
  }

  getParams(): AmbientParams {
    return { ...this.params };
  }

  /** 0–1, gobernado por la fase del portal. */
  setOpacity(value: number): void {
    this.opacity = Math.min(1, Math.max(0, value));
    this.needsRedraw = true;
  }

  get isActive(): boolean {
    return !this.disposed && this.opacity > 0.001;
  }

  /**
   * Dibuja un fotograma ambiental. Devuelve false si no había nada que
   * pintar (vídeo sin datos, pausa, opacidad cero). No analiza si no toca.
   */
  render(nowMs: number): boolean {
    if (this.disposed) return false;
    if (this.opacity <= 0.001) return false;
    const video = this.video;
    if (!video || video.readyState < 2 || video.videoWidth === 0) return false;
    if (video.paused || video.ended) return false;

    const dt = this.lastFrameMs > 0 ? Math.min(500, nowMs - this.lastFrameMs) : 16;
    this.lastFrameMs = nowMs;

    const due = this.intervalMs === 0 || nowMs - this.lastSampleMs >= this.intervalMs;
    if (due) {
      this.capture();
      this.lastSampleMs = nowMs;
    } else if (!this.needsRedraw) {
      // Entre muestras no se vuelve a pintar: el canvas conserva la última
      // luz. Ahorra GPU en T1/T2 sin que se note (la luz ya va suavizada).
      return false;
    }
    this.needsRedraw = false;

    // Mezcla temporal: 0,22 a 60 Hz ≈ 250 ms para asentarse. El primer
    // fotograma entra entero (uSmooth = 1) para no nacer en negro.
    const first = this.lastSampleMs === -Infinity;
    const smooth = first ? 1 : 1 - Math.exp(-dt / 260);
    this.mixMat.uniforms['uSmooth'].value = Math.min(1, Math.max(0.02, smooth));
    this.mixMat.uniforms['tPrevious'].value = this.prevTarget.texture;
    this.pass(this.mixMat, this.currTarget);

    // Desenfoque separable. Radio moderado: la mancha final la hace el
    // escalado a pantalla completa desde 160×90.
    const radius = 0.7 + (this.params.blur / 100) * 2.2;
    this.blurMat.uniforms['tSrc'].value = this.currTarget.texture;
    this.blurMat.uniforms['uTexel'].value = {
      x: radius / this.sample.width,
      y: radius / this.sample.height,
    };
    this.blurMat.uniforms['uDir'].value = { x: 1, y: 0 };
    this.pass(this.blurMat, this.blurA);
    this.blurMat.uniforms['tSrc'].value = this.blurA.texture;
    this.blurMat.uniforms['uDir'].value = { x: 0, y: 1 };
    this.pass(this.blurMat, this.blurB);

    this.compositeMat.uniforms['tWide'].value = this.blurB.texture;
    this.compositeMat.uniforms['tTight'].value = this.currTarget.texture;
    const frame = videoFrameUv(
      this.width,
      this.height,
      this.video.videoWidth,
      this.video.videoHeight
    );
    this.frameUv.set(frame.x, frame.y, frame.w, frame.h);
    this.compositeMat.uniforms['uTime'].value = nowMs / 1000;
    this.compositeMat.uniforms['uOpacity'].value = this.opacity;
    this.compositeMat.uniforms['uDiffusion'].value = this.params.diffusion / 100;
    this.compositeMat.uniforms['uEdgeTop'].value = [this.edgeTop.r / 255, this.edgeTop.g / 255, this.edgeTop.b / 255];
    this.compositeMat.uniforms['uEdgeBottom'].value = [this.edgeBottom.r / 255, this.edgeBottom.g / 255, this.edgeBottom.b / 255];
    this.compositeMat.uniforms['uEdgeLeft'].value = [this.edgeLeft.r / 255, this.edgeLeft.g / 255, this.edgeLeft.b / 255];
    this.compositeMat.uniforms['uEdgeRight'].value = [this.edgeRight.r / 255, this.edgeRight.g / 255, this.edgeRight.b / 255];
    this.pass(this.compositeMat, null);

    // Ping-pong: el resultado de este fotograma es el anterior del siguiente.
    const previous = this.prevTarget;
    this.prevTarget = this.currTarget;
    this.currTarget = previous;
    return true;
  }

  private capture(): void {
    const ctx = this.context;
    if (!ctx) return;
    try {
      ctx.drawImage(this.video, 0, 0, this.sample.width, this.sample.height);
      this.sourceTexture.needsUpdate = true;
      // Muestreo direccional de los cuatro bordes (Fase 4).
      try {
        const img = ctx.getImageData(0, 0, this.sample.width, this.sample.height);
        const edges = sampleEdgeColors(img.data, this.sample.width, this.sample.height);
        this.edgeTop = edges.top;
        this.edgeBottom = edges.bottom;
        this.edgeLeft = edges.left;
        this.edgeRight = edges.right;
      } catch {
        /* sin acceso a píxeles: se conservan los últimos */
      }
    } catch {
      /* vídeo aún sin fotograma válido */
    }
  }

  private pass(material: ShaderMaterial, target: WebGLRenderTarget | null): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCamera);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.sourceTexture.dispose();
    this.histA.dispose();
    this.histB.dispose();
    this.blurA.dispose();
    this.blurB.dispose();
    this.mixMat.dispose();
    this.blurMat.dispose();
    this.compositeMat.dispose();
    this.geometry.dispose();
    this.quadScene.clear();
  }
}
