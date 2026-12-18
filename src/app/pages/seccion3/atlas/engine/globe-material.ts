import { AdditiveBlending, BackSide, ShaderMaterial, Texture, Vector3 } from 'three';
import { ADL_PALETTE } from './atlas-palette';

/**
 * Desfase de longitud de la textura equirectangular (F3).
 * La esfera de Three pone su u=0 en −X y avanza hacia +Z en u=0,25; `geo.ts`
 * define 0° → +Z y 90°E → +X. La u de esfera para una longitud G es
 * 0,25 + G/360 y la del téxel es 0,5 + G/360, así que sumar 0,25 al muestrear
 * alinea la textura con los ejes del globo sin mover destinos ni anclas.
 */
export const TEXTURE_LNG_OFFSET = 0.25;

/** Dirección solar inicial neutra hasta que el puente envíe la hora. */
export const DEFAULT_SUN_DIR = { x: 0, y: 0, z: 1 };

const A = ADL_PALETTE;

const SURFACE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SURFACE_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform vec3 uSunDir;
  uniform float uLngOffset;
  uniform float uNightIntensity;
  uniform float uRelief;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  #define TEXEL vec2(1.0 / 2048.0, 1.0 / 1024.0)

  float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

  void main() {
    vec2 uv = vec2(vUv.x + uLngOffset, vUv.y);
    vec3 dayTex = texture2D(uDayMap, uv).rgb;
    vec3 nightTex = texture2D(uNightMap, uv).rgb;
    vec3 sun = normalize(uSunDir);

    // Máscara de océano derivada del color diurno (azul domina sobre rojo/verde).
    float ocean = smoothstep(0.04, 0.22, dayTex.b - max(dayTex.r, dayTex.g) * 1.02);

    // Relieve sutil: la pendiente de luminancia del mapa diurno desvía la
    // normal cuando hay relieve activo (uRelief = 0 lo apaga del todo).
    vec3 n = normalize(vWorldNormal);
    if (uRelief > 0.001) {
      float hL = lum(texture2D(uDayMap, uv - vec2(TEXEL.x, 0.0)).rgb);
      float hR = lum(texture2D(uDayMap, uv + vec2(TEXEL.x, 0.0)).rgb);
      float hD = lum(texture2D(uDayMap, uv - vec2(0.0, TEXEL.y)).rgb);
      float hU = lum(texture2D(uDayMap, uv + vec2(0.0, TEXEL.y)).rgb);
      vec3 t = normalize(dFdx(vWorldPos) - n * dot(dFdx(vWorldPos), n));
      vec3 b = normalize(cross(n, t));
      float k = uRelief * (1.0 - ocean) * 3.2;
      n = normalize(n - t * (hR - hL) * k - b * (hU - hD) * k);
    }

    float ndl = dot(n, sun);

    // Banda suave de crepúsculo: nunca una línea dura.
    float day = smoothstep(-0.08, 0.09, ndl);
    float dusk = smoothstep(-0.15, -0.01, ndl) * (1.0 - smoothstep(0.0, 0.10, ndl));
    float diffuse = max(ndl, 0.0);
    float lit = pow(diffuse, 0.82);

    vec3 dayCol = dayTex * (0.10 + 1.00 * lit);
    // Energía oceánica: profundidad y transición en océanos (no filtro uniforme).
    dayCol += vec3(${A.oceanEnergy.rgb.join(', ')}) * ocean * (0.05 + 0.03 * (1.0 - lit))
      * smoothstep(-0.15, 0.35, ndl);
    // Limb darkening: da volumen al disco (aprobado Fase 3B).
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    dayCol *= 0.85 + 0.15 * pow(max(dot(n, viewDir), 0.0), 0.5);
    // Resplandor solar sobre el océano (Blinn-Phong estrecho + brillo amplio).
    vec3 halfVec = normalize(sun + viewDir);
    float spec = pow(max(dot(n, halfVec), 0.0), 140.0);
    float sheen = pow(max(dot(n, halfVec), 0.0), 12.0);
    dayCol += vec3(${A.gold.rgb.join(', ')}) * (spec * 1.2 + sheen * 0.04) * ocean
      * smoothstep(-0.02, 0.30, ndl);

    // Noche: base azul profunda + luces cálidas con definición (sin fundir).
    vec3 lights = nightTex * 0.20 + nightTex * nightTex * uNightIntensity;
    vec3 nightCol = vec3(0.005, 0.008, 0.016)
      + lights * vec3(1.0, 0.84, 0.62) * 1.55
      + dayTex * vec3(0.005, 0.008, 0.015);
    vec3 col = mix(nightCol, dayCol, day);
    // Brillo cálido del crepúsculo, más débil sobre el océano.
    col += vec3(1.0, 0.46, 0.18) * dusk * 0.10 * (1.0 - ocean * 0.55);
    // Bioluminiscencia: acento selectivo en costas (fracción espacial), de noche.
    float coast = smoothstep(0.05, 0.25, abs(dFdx(ocean)) + abs(dFdy(ocean)));
    float coastSel = step(0.55, fract(sin(dot(vWorldPos.xz, vec2(12.9898, 78.233))) * 43758.5453));
    float bioAmt = coast * coastSel * (1.0 - day) * 0.35;
    col += vec3(${A.bio.rgb.join(', ')}) * bioAmt;

    // Salida lineal HDR: el pase final aplica ACES + sRGB (post-processing.ts).
    gl_FragColor = vec4(col, 1.0);
  }
`;

const ATMOSPHERE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(-mvPosition.xyz);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const ATMOSPHERE_FRAGMENT = /* glsl */ `
  uniform vec3 uColorDay;
  uniform vec3 uColorNight;
  uniform vec3 uSunDir;
  uniform float uIntensity;
  uniform float uPower;
  varying vec3 vNormal;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;

  void main() {
    float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewDir)));
    // El alfa cae a cero antes del borde geométrico: sin anillo visible.
    float edge = 1.0 - smoothstep(0.72, 1.0, rim);
    float halo = pow(rim, uPower) * edge;
    vec3 sun = normalize(uSunDir);
    float ndl = dot(normalize(vWorldNormal), sun);

    float daySide = smoothstep(-0.28, 0.42, ndl);
    float dusk = smoothstep(-0.38, 0.02, ndl) * (1.0 - smoothstep(0.02, 0.38, ndl));

    // Dispersión hacia adelante: brillo cuando el Sol queda tras el limbo.
    vec3 away = normalize(vWorldPos - cameraPosition);
    float back = pow(max(dot(away, sun), 0.0), 5.0);

    vec3 col = mix(uColorNight, uColorDay, daySide);
    // Crepúsculo: dorado solar de la paleta aprobada (no naranja ajeno).
    col += vec3(${A.gold.rgb.join(', ')}) * dusk * 0.40;
    // Dispersión hacia adelante: brillo cuando el Sol queda tras el limbo.
    col += vec3(${A.gold.rgb.join(', ')}) * back * 0.45;
    // Energía oceánica: transición atmosférica (crepúsculo).
    col += vec3(${A.oceanEnergy.rgb.join(', ')}) * dusk * 0.20;
    // Bioluminiscencia: acento sutil en el borde nocturno (no halo completo).
    col += vec3(${A.bio.rgb.join(', ')}) * pow(rim, 3.0) * (1.0 - daySide) * 0.12;

    // Haze en el limbo diurno (aprobado Fase 3B), discreto.
    col += vec3(${A.ice.rgb.join(', ')}) * pow(rim, 2.0) * daySide * 0.06;

    // Presencia solar: mas visible de noche y en el terminador, discreta de dia.
    float nightSide = 1.0 - daySide;
    // H-03 corregido (decisión K-3, opción conservadora): el techo sube a 1.36,
    // por encima del máximo real de la suma (1.35025 en elevación −3.57°).
    // Antes el techo 1.25 aplanaba el factor en una meseta de ~12.79° de
    // elevación (el brillo del halo no cambiaba en toda la banda). Ahora el
    // factor es continuo y estrictamente monótono a ambos lados del pico:
    // rango 0.20 (día pleno) a 1.35025 (crepúsculo), sin meseta. No cambia
    // el valor de día ni el de noche; el pico del crepúsculo sube ~8 %.
    float solarFactor = 0.20 + 0.80 * nightSide + 0.60 * dusk;
    solarFactor = clamp(solarFactor, 0.0, 1.36);
    float alpha = halo * uIntensity * solarFactor * (1.0 + 0.25 * back * dusk);
    alpha = clamp(alpha, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

export interface SurfaceOptions {
  /** Fuerza del relieve (0 = apagado). */
  relief?: number;
}

export function createSurfaceMaterial(
  dayTexture: Texture,
  nightTexture: Texture,
  opts: SurfaceOptions = {}
): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uDayMap: { value: dayTexture },
      uNightMap: { value: nightTexture },
      uSunDir: { value: new Vector3(DEFAULT_SUN_DIR.x, DEFAULT_SUN_DIR.y, DEFAULT_SUN_DIR.z) },
      uLngOffset: { value: TEXTURE_LNG_OFFSET },
      uNightIntensity: { value: 1.35 },
      uRelief: { value: opts.relief ?? 0 },
    },
    vertexShader: SURFACE_VERTEX,
    fragmentShader: SURFACE_FRAGMENT,
    transparent: false,
    depthWrite: true,
  });
}

export type AtmosphereKind = 'rim' | 'glow';

export function createAtmosphereMaterial(kind: AtmosphereKind = 'rim'): ShaderMaterial {
  const rim = kind === 'rim';
  return new ShaderMaterial({
    uniforms: {
      uColorDay: { value: new Vector3(A.ice.rgb[0], A.ice.rgb[1], A.ice.rgb[2]) },
      uColorNight: { value: new Vector3(A.oceanDeep.rgb[0], A.oceanDeep.rgb[1], A.oceanDeep.rgb[2]) },
      uSunDir: { value: new Vector3(DEFAULT_SUN_DIR.x, DEFAULT_SUN_DIR.y, DEFAULT_SUN_DIR.z) },
      uIntensity: { value: rim ? 0.60 : 0.05 },
      uPower: { value: rim ? 6.0 : 4.0 },
    },
    vertexShader: ATMOSPHERE_VERTEX,
    fragmentShader: ATMOSPHERE_FRAGMENT,
    side: BackSide,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}
