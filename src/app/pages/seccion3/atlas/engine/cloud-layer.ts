import { Mesh, ShaderMaterial, SphereGeometry, Texture, Vector3 } from 'three';
import { TEXTURE_LNG_OFFSET } from './globe-material';
import { DEFAULT_SUN_DIR } from './globe-material';
import type { ResourceRegistry } from './resource-registry';

const CLOUD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CLOUD_FRAGMENT = /* glsl */ `
  uniform sampler2D uCloudMap;
  uniform vec3 uSunDir;
  uniform float uLngOffset;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    vec2 uv = vec2(vUv.x + uLngOffset, vUv.y);
    float c = texture2D(uCloudMap, uv).r;
    // Umbral suave: el fondo oscuro del compuesto no cuenta como nube.
    float cover = smoothstep(0.50, 0.82, c);
    if (cover <= 0.002) discard;

    vec3 n = normalize(vWorldNormal);
    float ndl = dot(n, normalize(uSunDir));
    float day = smoothstep(-0.18, 0.30, ndl);
    float dawn = smoothstep(-0.20, -0.02, ndl) * (1.0 - smoothstep(-0.02, 0.28, ndl));

    // De dia son blancas; en el crepusculo se tiñen; de noche casi desaparecen.
    vec3 col = mix(vec3(0.97, 0.98, 1.0), vec3(1.0, 0.62, 0.36), dawn * 0.55);
    col *= 0.08 + 0.92 * day;
    // La parte fina del borde de cada nube se aclara (borde iluminado).
    col *= 0.88 + 0.22 * (1.0 - cover);

    float alpha = cover * uOpacity * (0.08 + 0.92 * day);
    gl_FragColor = vec4(col, alpha);
  }
`;

export interface CloudLayer {
  material: ShaderMaterial;
  mesh: Mesh;
}

export function createCloudLayer(
  registry: ResourceRegistry,
  texture: Texture,
  segments: { width: number; height: number },
  opacity = 0.45
): CloudLayer {
  const geometry = registry.track(new SphereGeometry(1.010, segments.width, segments.height));
  const material = registry.track(
    new ShaderMaterial({
      uniforms: {
        uCloudMap: { value: texture },
        uSunDir: {
          value: new Vector3(DEFAULT_SUN_DIR.x, DEFAULT_SUN_DIR.y, DEFAULT_SUN_DIR.z),
        },
        uLngOffset: { value: TEXTURE_LNG_OFFSET },
        uOpacity: { value: opacity },
      },
      vertexShader: CLOUD_VERTEX,
      fragmentShader: CLOUD_FRAGMENT,
      transparent: true,
      depthWrite: false,
    })
  );
  const mesh = registry.track(new Mesh(geometry, material));
  mesh.name = 'atlas-clouds';
  return { material, mesh };
}
