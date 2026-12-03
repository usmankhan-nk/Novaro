export type HeroRotationBehavior = 'continuous' | 'alternate' | 'drag-only';

export type HeroLightingPreset = 'studio' | 'cool' | 'warm';

export interface HeroConfig {
  enabled: boolean;
  published: boolean;
  modelUrl: string | null;
  modelPublicId: string | null;
  modelFormat: 'glb' | 'gltf';
  rotationBehavior: HeroRotationBehavior;
  rotationSpeed: number;
  mouseInteraction: boolean;
  lightingPreset: HeroLightingPreset;
  mobileOptimized: boolean;
  updatedAt: string;
}

export type HeroConfigInput = Omit<HeroConfig, 'updatedAt'>;
