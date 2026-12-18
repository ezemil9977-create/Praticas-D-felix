import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import type { ResourceRegistry } from './resource-registry';

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform float uStarDensity;
  varying vec3 vDir;

  float hash31(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  // sRGB -> lineal. La escena se dibuja en un objetivo HalfFloat y el pase
  // final aplica ACES y la codificacion sRGB (post-processing.ts); por tanto
  // los colores que entran a este shader deben ser lineales. La paleta esta
  // escrita en sRGB, asi que se convierte aqui. Sin esta conversion el abismo
  // se mostraba como un azul claro (B~95) en vez del #030817 previsto.
  vec3 srgbToLinear(vec3 c) {
    vec3 lo = c / 12.92;
    vec3 hi = pow((c + 0.055) / 1.055, vec3(2.4));
    return mix(lo, hi, step(vec3(0.04045), c));
  }

  // Inversa exacta del pase final (post-processing.ts): exposure 1.08 ->
  // aces() -> saturacion 1.07 -> contraste 1.05. Devuelve el valor lineal de
  // escena que se muestra en pantalla como el sRGB indicado. Es necesaria
  // porque el contraste (col - 0.5) * 1.05 + 0.5 tiene un corte en 0.0238:
  // el abismo lineal (0.0086 en B) queda por debajo y se recortaba a negro.
  // La conversion sRGB -> lineal es el primer paso de esta inversa, no una
  // correccion aparte: no hay conversion doble.
  vec3 displayToScene(vec3 c) {
    vec3 y = srgbToLinear(c);
    y = (y + 0.025) / 1.05; // inversa del contraste
    float lum = dot(y, vec3(0.2126, 0.7152, 0.0722));
    y = (y + 0.07 * lum) / 1.07; // inversa de la saturacion
    vec3 a = 2.43 * y - 2.51; // inversa de aces(): (2.43y-2.51)x^2 + (0.59y-0.03)x + 0.14y = 0
    vec3 b = 0.59 * y - 0.03;
    vec3 d = sqrt(max(b * b - 0.56 * a * y, 0.0));
    return max((-b - d) / (2.0 * a) / 1.08, 0.0); // inversa de la exposure
  }

  void main() {
    vec3 d = normalize(vDir);

    // H-01: las capas 0 (abismo) y 1 (nebulosa) no dependen de uStarDensity;
    // solo las estrellas (capa 2) y los anclares se apagan con uStarDensity=0.
    // Con T3 (uStarDensity=0) el cielo conserva abismo y nebulosa.
    // --- Capa 0: Abismo base (#030817) con un degradado radial muy tenue
    //     hacia el oceano profundo alrededor del planeta. El peso bajo
    //     (Fase 4B-2, corrección C) evita el disco azul de fondo.
    //     Calibracion C'': los dos colores se eligen por lo que se ve en
    //     pantalla, no por el valor que entra al shader. El 3 % de paso hacia
    //     #082C43 apenas movia un nivel tras ACES y contraste, y el gradiente
    //     desaparecia. El extremo del degradado se calibra para que el 3 %
    //     produzca un paso visible (B 23 -> 43) con la misma direccion
    //     cromatica que #082C43 y sin pasar el limite de campo (70 B). ---
    vec3 abismo = displayToScene(vec3(0.0118, 0.0314, 0.0902)); // #030817
    vec3 oceanCenter = displayToScene(vec3(0.0196, 0.1098, 0.1686)); // #051C2B
    // centerGlow solo aporta 0.03 en el centro, asi que el extremo lineal del
    // degradado se escala por 1/0.03: mix(abismo, oceanScale, 0.03) cae justo
    // en el color que se ve en pantalla (#051C2B en el centro del cielo).
    vec3 oceanDeep = abismo + (oceanCenter - abismo) / 0.03;
    vec3 centerDir = normalize(vec3(0.0, 0.05, -1.0));
    float centerDist = length(d - centerDir);
    float centerGlow = smoothstep(1.20, 0.0, centerDist);
    vec3 col = mix(abismo, oceanDeep, centerGlow * 0.03);

    // --- Capa 1: Nebulosidad ambiental (opacidad maxima 0.075 < 0.08).
    //     Tres velos separados, no centrados en el planeta, para que aporten
    //     profundidad sin teñir todo el fondo de azul. ---
    float n1 = smoothstep(0.78, 0.0, length(d - normalize(vec3(-0.42, 0.22, -0.88))));
    float n2 = smoothstep(0.70, 0.0, length(d - normalize(vec3(0.48, -0.14, -0.86))));
    float n3 = smoothstep(0.62, 0.0, length(d - normalize(vec3(0.08, 0.46, -0.88))));
    float neb = n1 * 0.45 + n2 * 0.35 + n3 * 0.20;
    col += vec3(0.050, 0.300, 0.450) * neb * 0.075;

    // --- Capa 2: Estrellas con agrupaciones organicas. La densidad del
    //     perfil multiplica la probabilidad real de estrella, no solo su brillo. ---
    vec3 p = d * 190.0;
    vec3 cell = floor(p);
    vec3 f = fract(p) - 0.5;
    float h = hash31(cell);
    float h2 = hash31(cell + 19.19);
    float h3 = hash31(cell + 37.71);

    // Campo de agrupacion de escala grande: crea zonas densas y vacias.
    float cluster = hash31(floor(cell / 7.0) + 11.3);
    float clusterField = 0.30 + 1.40 * smoothstep(0.42, 0.86, cluster);
    float starChance = 0.016 * uStarDensity * clusterField;
    float star = step(1.0 - starChance, h);

    // Tamano variable por estrella (no todas son puntos iguales).
    float size = 0.20 + 0.26 * h3;
    float core = smoothstep(size, 0.02, length(f));
    float halo = smoothstep(size * 2.6, 0.0, length(f)) * 0.16;
    float power = 0.22 + 1.55 * pow(h2, 9.0);
    vec3 tintCold = vec3(0.66, 0.78, 1.0);
    vec3 tintWarm = vec3(1.0, 0.87, 0.72);
    vec3 tint = mix(tintCold, tintWarm, step(0.62, h2));
    col += tint * star * (core + halo) * power;

    // Anclas brillantes (3-5 estrellas de referencia). Se apagan con la
    // densidad del perfil, igual que el resto del campo estelar.
    vec3 a0 = normalize(vec3(0.62, 0.28, -0.72));
    vec3 a1 = normalize(vec3(-0.50, 0.38, -0.62));
    vec3 a2 = normalize(vec3(0.18, -0.48, -0.84));
    vec3 a3 = normalize(vec3(-0.32, -0.22, -0.92));
    float an0 = smoothstep(0.014, 0.0, length(d - a0));
    float an1 = smoothstep(0.012, 0.0, length(d - a1));
    float an2 = smoothstep(0.013, 0.0, length(d - a2));
    float an3 = smoothstep(0.011, 0.0, length(d - a3));
    col += vec3(1.0) * an0 * 1.5 * uStarDensity;
    col += vec3(0.85, 0.92, 1.0) * an1 * 1.3 * uStarDensity;
    col += vec3(1.0, 0.95, 0.85) * an2 * 1.2 * uStarDensity;
    col += vec3(0.9, 0.95, 1.0) * an3 * 1.1 * uStarDensity;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export interface SkyLayer {
  material: ShaderMaterial;
  mesh: Mesh;
}

export interface SkyLayerOptions {
  /** Factor de densidad de estrellas (0..1), escalado por perfil T0-T3. */
  starDensity?: number;
}

export function createSkyLayer(registry: ResourceRegistry, opts: SkyLayerOptions = {}): SkyLayer {
  const density = Math.max(0, Math.min(1, opts.starDensity ?? 1));
  const geometry = registry.track(new SphereGeometry(50, 32, 24));
  const material = registry.track(
    new ShaderMaterial({
      uniforms: { uStarDensity: { value: density } },
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: BackSide,
      depthWrite: false,
      depthTest: false,
    })
  );
  const mesh = registry.track(new Mesh(geometry, material));
  mesh.name = 'atlas-sky';
  mesh.renderOrder = -10;
  return { material, mesh };
}
