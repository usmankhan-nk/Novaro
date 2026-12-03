import { HeroConfig } from '@/types/hero';

export const DEFAULT_HERO_CONFIG: HeroConfig = {
  enabled: true,
  published: true,
  modelUrl: null,
  modelPublicId: null,
  modelFormat: 'glb',
  rotationBehavior: 'continuous',
  rotationSpeed: 0.3,
  mouseInteraction: true,
  lightingPreset: 'studio',
  mobileOptimized: true,
  updatedAt: '1970-01-01T00:00:00.000Z',
};
