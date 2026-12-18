import {
  DataTexture,
  Group,
  Mesh,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Texture,
} from 'three';
import { createCloudLayer } from './cloud-layer';
import { createAtmosphereMaterial, createSurfaceMaterial } from './globe-material';
import { qualityFor } from './quality';
import type { QualityProfile } from './quality';
import { ResourceRegistry } from './resource-registry';
import { createSkyLayer } from './space';
import type { PerfTier } from '../core/perf-tier';

export const PLANET_RADIUS = 1;
export const ATMOSPHERE_SCALE = 1.035;
export const GLOW_SCALE = 1.08;

export interface SceneOptions {
  /** Nivel de rendimiento aprobado; manda sobre el perfil visual. */
  tier: PerfTier;
  /** Textura diurna ya cargada. */
  dayTexture: Texture;
  /** Textura nocturna; si aún no llegó se usa un negro de 1×1. */
  nightTexture?: Texture;
  /** Textura de nubes ya cargada; sin ella no hay capa de nubes. */
  cloudTexture?: Texture;
  /** Perfil visual; por defecto se deriva del nivel. */
  quality?: QualityProfile;
}

export interface GlobeScene {
  scene: Scene;
  planet: Group;
  surfaceMaterial: ShaderMaterial;
  atmosphereMaterial: ShaderMaterial;
  glowMaterial: ShaderMaterial | null;
  cloudMaterial: ShaderMaterial | null;
  cloudMesh: Mesh | null;
  skyMaterial: ShaderMaterial | null;
}

/** Negro 1×1 provisional para el lado nocturno mientras carga la textura. */
function createPlaceholderNight(registry: ResourceRegistry): Texture {
  const texture = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, RGBAFormat);
  texture.needsUpdate = true;
  return registry.track(texture);
}

/**
 * Construye la escena: fondo estelar, esfera día/noche, nubes, halo y resplandor.
 * La iluminación se resuelve en los shaders con el vector solar (sin luces Three).
 * Todo pasa por el ResourceRegistry.
 */
export function buildGlobeScene(registry: ResourceRegistry, opts: SceneOptions): GlobeScene {
  const quality = opts.quality ?? qualityFor(opts.tier);
  const scene = new Scene();
  const planet = new Group();

  // El cielo existe en todos los perfiles: T3 conserva abismo, degradado y
  // nebulosa, y apaga solo las estrellas. H-01: la decisión de 4B-1 mantiene
  // las estrellas apagadas en T3 (K-1 opción (a)). El valor 0.0 es intencional
  // y documentado: multiplica `starChance` y los anclares en space.ts, de modo
  // que con 0 no se generan estrellas ni anclares. No se usa en ninguna otra
  // cuenta del cielo (abismo y nebulosa no dependen de uStarDensity), por lo
  // que no es un 0 accidental ni afecta a otros cálculos. No se cambia sin
  // decisión de dirección (K-1).
  const starDensity =
    quality.id === 'T0' ? 1.0 : quality.id === 'T1' ? 0.75 : quality.id === 'T2' ? 0.45 : 0.0;
  const sky = createSkyLayer(registry, { starDensity });
  const skyMaterial: ShaderMaterial = sky.material;
  scene.add(sky.mesh);

  scene.add(planet);

  const geometry = registry.track(
    new SphereGeometry(PLANET_RADIUS, quality.segments.width, quality.segments.height)
  );
  const night = opts.nightTexture ?? createPlaceholderNight(registry);
  const surfaceMaterial = registry.track(
    createSurfaceMaterial(opts.dayTexture, night, { relief: quality.relief })
  );
  const sphere = new Mesh(geometry, surfaceMaterial);
  sphere.name = 'atlas-planet';
  planet.add(sphere);

  let cloudMaterial: ShaderMaterial | null = null;
  let cloudMesh: Mesh | null = null;
  if (quality.clouds && opts.cloudTexture) {
    const clouds = createCloudLayer(registry, opts.cloudTexture, {
      width: Math.max(24, Math.floor(quality.segments.width / 2)),
      height: Math.max(16, Math.floor(quality.segments.height / 2)),
    });
    cloudMaterial = clouds.material;
    cloudMesh = clouds.mesh;
    planet.add(clouds.mesh);
  }

  const atmosphereGeometry = registry.track(
    new SphereGeometry(PLANET_RADIUS * ATMOSPHERE_SCALE, 64, 40)
  );
  const atmosphereMaterial = registry.track(createAtmosphereMaterial('rim'));
  // Fuerza atmosférica por perfil (Fase 4B-2, Etapa B): T0 1.00, T1 0.85,
  // T2 0.45, T3 0.00. Se escala la base del rim (0.60) sin tocar el material
  // de superficie ni la geometría. T3 queda desactivado.
  const atmoStrength =
    quality.id === 'T0' ? 1.0 : quality.id === 'T1' ? 0.85 : quality.id === 'T2' ? 0.45 : 0.0;
  atmosphereMaterial.uniforms['uIntensity'].value = 0.60 * atmoStrength;
  const atmosphere = new Mesh(atmosphereGeometry, atmosphereMaterial);
  atmosphere.name = 'atlas-atmosphere';
  atmosphere.visible = atmoStrength > 0.001;
  planet.add(atmosphere);

  let glowMaterial: ShaderMaterial | null = null;
  if (quality.outerGlow) {
    const glowGeometry = registry.track(
      new SphereGeometry(PLANET_RADIUS * GLOW_SCALE, 48, 32)
    );
    glowMaterial = registry.track(createAtmosphereMaterial('glow'));
    // Mismo factor de perfil que el rim (glow solo existe en T0/T1).
    const glowStrength = atmoStrength;
    glowMaterial.uniforms['uIntensity'].value = 0.05 * glowStrength;
    const glow = new Mesh(glowGeometry, glowMaterial);
    glow.name = 'atlas-glow';
    glow.visible = glowStrength > 0.001;
    planet.add(glow);
  }

  return { scene, planet, surfaceMaterial, atmosphereMaterial, glowMaterial, cloudMaterial, cloudMesh, skyMaterial };
}

/**
 * Añade la capa de nubes a una escena ya construida, sin reconstruirla.
 * Evita duplicar cielo, planeta, atmósfera y etiquetas cuando la textura de
 * nubes llega después de la escena (H-06).
 */
export function addCloudLayer(
  registry: ResourceRegistry,
  root: GlobeScene,
  cloudTexture: Texture,
  quality: QualityProfile
): { material: ShaderMaterial; mesh: Mesh } {
  const clouds = createCloudLayer(registry, cloudTexture, {
    width: Math.max(24, Math.floor(quality.segments.width / 2)),
    height: Math.max(16, Math.floor(quality.segments.height / 2)),
  });
  root.planet.add(clouds.mesh);
  root.cloudMaterial = clouds.material;
  root.cloudMesh = clouds.mesh;
  return clouds;
}
