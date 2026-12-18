import {
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
  WebGLRenderTarget,
  type Camera,
} from 'three';
import type { ResourceRegistry } from './resource-registry';

/**
 * Pipeline de postprocesamiento HDR (Mision 10.1 §5), integrado en el unico
 * ciclo del motor: la escena se renderiza a un objetivo HalfFloat, el bloom
 * trabaja a mitad de resolucion y un pase final aplica ACES + grado + sRGB +
 * viñeta + dither anti-banding. Sin librerias nuevas: helpers propios sobre
 * three ya instalado. Los materiales de escena escriben lineal sin tone
 * mapping; todo el tone mapping vive aqui, en un solo lugar.
 */

const QUAD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BRIGHT_FRAGMENT = /* glsl */ `
  uniform sampler2D tSrc;
  uniform float uThreshold;
  uniform float uKnee;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tSrc, vUv).rgb;
    float b = max(c.r, max(c.g, c.b));
    float soft = clamp((b - uThreshold + uKnee) / (2.0 * uKnee), 0.0, 1.0);
    float contribution = max(soft * soft * (2.0 - soft), 0.0);
    float scale = contribution * uThreshold / max(b, 1e-4);
    gl_FragColor = vec4(c * scale, 1.0);
  }
`;

const BLUR_FRAGMENT = /* glsl */ `
  uniform sampler2D tSrc;
  uniform vec2 uTexel;
  uniform vec2 uDir;
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv;
    vec2 o = uDir * uTexel;
    vec3 c = texture2D(tSrc, uv).rgb * 0.227027;
    c += texture2D(tSrc, uv + o * 1.3846).rgb * 0.3162162;
    c += texture2D(tSrc, uv - o * 1.3846).rgb * 0.3162162;
    c += texture2D(tSrc, uv + o * 3.2308).rgb * 0.0702703;
    c += texture2D(tSrc, uv - o * 3.2308).rgb * 0.0702703;
    gl_FragColor = vec4(c, 1.0);
  }
`;

const COMPOSITE_FRAGMENT = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tBloom;
  uniform float uBloom;
  uniform float uExposure;
  uniform float uSaturation;
  uniform float uContrast;
  uniform float uVignette;
  varying vec2 vUv;

  vec3 aces(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  vec3 toSrgb(vec3 c) {
    vec3 lo = c * 12.92;
    vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), c));
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec3 hdr = texture2D(tScene, vUv).rgb;
    hdr += texture2D(tBloom, vUv).rgb * uBloom;
    hdr *= uExposure;

    vec3 col = aces(hdr);

    float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(vec3(lum), col, uSaturation);
    col = (col - 0.5) * uContrast + 0.5;

    float dist = distance(vUv, vec2(0.5));
    col *= 1.0 - uVignette * smoothstep(0.32, 0.86, dist);

    col = clamp(col, 0.0, 1.0);
    col = toSrgb(col);

    // Dither de 1 LSB: elimina las bandas en el degradado del fondo y la atmósfera.
    col += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export interface PostSettings {
  exposure: number;
  saturation: number;
  contrast: number;
  vignette: number;
  bloomStrength: number;
  bloomThreshold: number;
}

/** Valores cinematograficos sobrios (sin bloom exagerado ni viñeta excesiva). */
export const POST_DEFAULTS: PostSettings = {
  exposure: 1.08,
  saturation: 1.07,
  contrast: 1.05,
  vignette: 0.28,
  bloomStrength: 0.55,
  bloomThreshold: 0.72,
};

/** Tamaño de un nivel de bloom: ceil en cada eje. */
export function scaledSize(
  width: number,
  height: number,
  divisor: number
): { width: number; height: number } {
  const d = Math.max(1, Math.floor(divisor));
  return {
    width: Math.max(1, Math.ceil(width / d)),
    height: Math.max(1, Math.ceil(height / d)),
  };
}

export interface PostOptions {
  bloom: boolean;
  bloomScale: number;
  samples: number;
  settings?: Partial<PostSettings>;
}

export class AtlasPost {
  private readonly renderer: WebGLRenderer;
  private readonly bloomEnabled: boolean;
  private readonly bloomScale: number;
  private readonly settings: PostSettings;

  private sceneTarget!: WebGLRenderTarget;
  private bloomA!: WebGLRenderTarget;
  private bloomB!: WebGLRenderTarget;

  private readonly quadScene = new Scene();
  private readonly quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad: Mesh;

  private readonly brightMat: ShaderMaterial;
  private readonly blurMat: ShaderMaterial;
  private readonly compositeMat: ShaderMaterial;
  private readonly quadGeometry: PlaneGeometry;

  private width = 1;
  private height = 1;
  private disposed = false;

  constructor(
    renderer: WebGLRenderer,
    registry: ResourceRegistry,
    opts: PostOptions
  ) {
    this.renderer = renderer;
    this.bloomEnabled = opts.bloom;
    this.bloomScale = Math.max(1, opts.bloomScale);
    this.settings = { ...POST_DEFAULTS, ...(opts.settings ?? {}) };

    // La geometría del quad es propiedad de este pase, no del registro de
    // vida del motor: cada reconstrucción de escena por cambio de perfil crea
    // un AtlasPost nuevo y el anterior debe liberar la suya (H-21). Antes se
    // registraba en el registro compartido y cada cambio de perfil dejaba una
    // geometría viva en GPU.
    const geometry = (this.quadGeometry = new PlaneGeometry(2, 2));

    this.brightMat = registry.track(
      new ShaderMaterial({
        uniforms: {
          tSrc: { value: null },
          uThreshold: { value: this.settings.bloomThreshold },
          uKnee: { value: 0.18 },
        },
        vertexShader: QUAD_VERTEX,
        fragmentShader: BRIGHT_FRAGMENT,
        depthTest: false,
        depthWrite: false,
      })
    );
    this.blurMat = registry.track(
      new ShaderMaterial({
        uniforms: {
          tSrc: { value: null },
          uTexel: { value: null },
          uDir: { value: null },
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
          tScene: { value: null },
          tBloom: { value: null },
          uBloom: { value: this.bloomEnabled ? this.settings.bloomStrength : 0 },
          uExposure: { value: this.settings.exposure },
          uSaturation: { value: this.settings.saturation },
          uContrast: { value: this.settings.contrast },
          uVignette: { value: this.settings.vignette },
        },
        vertexShader: QUAD_VERTEX,
        fragmentShader: COMPOSITE_FRAGMENT,
        depthTest: false,
        depthWrite: false,
      })
    );

    this.quad = new Mesh(geometry, this.compositeMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    this.sceneTarget = registry.track(
      new WebGLRenderTarget(1, 1, {
        type: HalfFloatType,
        format: RGBAFormat,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: true,
        samples: Math.max(0, opts.samples),
      })
    );
    this.bloomA = this.makeBloomTarget(registry);
    this.bloomB = this.makeBloomTarget(registry);
  }

  private makeBloomTarget(registry: ResourceRegistry): WebGLRenderTarget {
    return registry.track(
      new WebGLRenderTarget(1, 1, {
        type: HalfFloatType,
        format: RGBAFormat,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
      })
    );
  }

  /** Ajusta todos los objetivos al tamaño del buffer de dibujo. */
  setSize(width: number, height: number): void {
    if (this.disposed) return;
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    this.width = w;
    this.height = h;
    this.sceneTarget.setSize(w, h);
    const b = scaledSize(w, h, this.bloomScale);
    this.bloomA.setSize(b.width, b.height);
    this.bloomB.setSize(b.width, b.height);
  }

  render(scene: Scene, camera: Camera): void {
    if (this.disposed) return;
    const r = this.renderer;

    r.setRenderTarget(this.sceneTarget);
    r.render(scene, camera);

    if (this.bloomEnabled) {
      this.brightMat.uniforms['tSrc'].value = this.sceneTarget.texture;
      this.pass(this.brightMat, this.bloomA);
      this.blurPass(this.bloomA, this.bloomB);
      this.blurPass(this.bloomB, this.bloomA);
      this.blurPass(this.bloomA, this.bloomB);
      this.blurPass(this.bloomB, this.bloomA);
    }

    this.compositeMat.uniforms['tScene'].value = this.sceneTarget.texture;
    this.compositeMat.uniforms['tBloom'].value = this.bloomA.texture;
    this.pass(this.compositeMat, null);
  }

  private blurPass(from: WebGLRenderTarget, to: WebGLRenderTarget): void {
    this.blurMat.uniforms['tSrc'].value = from.texture;
    this.blurMat.uniforms['uTexel'].value = {
      x: 1 / Math.max(1, from.width),
      y: 1 / Math.max(1, from.height),
    };
    // Alterna la dirección según el destino para invertir el ping-pong.
    const horizontal = to === this.bloomB;
    this.blurMat.uniforms['uDir'].value = { x: horizontal ? 1 : 0, y: horizontal ? 0 : 1 };
    this.pass(this.blurMat, to);
  }

  private pass(material: ShaderMaterial, target: WebGLRenderTarget | null): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.quadCamera);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.sceneTarget.dispose();
    this.bloomA.dispose();
    this.bloomB.dispose();
    this.brightMat.dispose();
    this.blurMat.dispose();
    this.compositeMat.dispose();
    this.quadGeometry.dispose();
    // Los materiales también están en el ResourceRegistry, donde el
    // disposeAll del motor vuelve a liberarlos (inocuo); la geometría del
    // quad se libera aquí porque es propiedad de este pase.
  }

  get drawingSize(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }
}
