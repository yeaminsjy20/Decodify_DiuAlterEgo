import type { Theme, ThemeName } from '@/types';

/**
 * Visual themes. A level picks one with `"theme": "cave"`.
 *
 * Colours are plain numbers so you can pass them straight to Phaser.
 * Add a theme here and it is instantly usable in any level JSON.
 */
export const THEMES: Record<ThemeName, Theme> = {
  // TODO(workshop): add your own theme here (challenge 7).
  meadow: {
    sky: 0x7dc4e8,
    hillFar: 0x9fd39a,
    hillNear: 0x6fb56a,
    cloud: 0xf6fbff,
    accent: 0x3f8f4a,
  },
  cave: {
    sky: 0x191a2b,
    hillFar: 0x2b2d46,
    hillNear: 0x3a3d5c,
    cloud: 0x4b4e73,
    accent: 0x8f7bd8,
  },
  dusk: {
    sky: 0x3b2b57,
    hillFar: 0x5b3f74,
    hillNear: 0x7c4f7e,
    cloud: 0xf0b8a8,
    accent: 0xe38f5c,
  },
  cyber: {
    sky: 0x0b1628,
    hillFar: 0x132640,
    hillNear: 0x1b3757,
    cloud: 0x38bdf8,
    accent: 0x22d3ee,
  },
  aurora: {
    sky: 0x101935,
    hillFar: 0x1d2d57,
    hillNear: 0x224861,
    cloud: 0x6ee7b7,
    accent: 0x34d399,
  },
  vault: {
    sky: 0x1c0f1d,
    hillFar: 0x32182f,
    hillNear: 0x4a203b,
    cloud: 0xfb7185,
    accent: 0xf59e0b,
  },
};

export function resolveTheme(name?: string): Theme {
  if (name && name in THEMES) return THEMES[name as ThemeName];
  return THEMES.meadow;
}
