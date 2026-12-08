import type { Theme, ThemeName } from '@/types';

/**
 * Vibrant "Sticker-Pop Toybox & Cassette Carnival" visual palettes.
 * Every theme has cohesive, joyful contrast so foreground characters and hazards pop.
 */
export const THEMES: Record<ThemeName, Theme> = {
  meadow: {
    sky: 0x5cc8ff,
    hillFar: 0x8ce99a,
    hillNear: 0x51cf66,
    cloud: 0xffffff,
    accent: 0xffd43b,
  },
  cave: {
    sky: 0x2b235a,
    hillFar: 0x433582,
    hillNear: 0x5c47a8,
    cloud: 0xb197fc,
    accent: 0x63e6be,
  },
  dusk: {
    sky: 0xff8787,
    hillFar: 0xcc5de8,
    hillNear: 0x845ef7,
    cloud: 0xfff3bf,
    accent: 0xffec99,
  },
  cyber: {
    // "Mint-Pop Cassette Studio" — bright cobalt-berry sky with candy-mint & bubblegum hills
    sky: 0x243b82,
    hillFar: 0x3b5bdb,
    hillNear: 0x5c7cfa,
    cloud: 0x99e9f2,
    accent: 0x38d9a9,
  },
  aurora: {
    // "Starlight Candy Carnival" — dreamy plum-indigo sky with cotton-candy coral & mint hills
    sky: 0x362266,
    hillFar: 0x5f3dc4,
    hillNear: 0x7950f2,
    cloud: 0xffdeeb,
    accent: 0xff922b,
  },
  vault: {
    // "Grand Jukebox Finale" — rich berry-velvet stage with golden spotlight accents
    sky: 0x3b1847,
    hillFar: 0x672578,
    hillNear: 0x8a308f,
    cloud: 0xffe066,
    accent: 0xff6b6b,
  },
};

export function resolveTheme(name?: string): Theme {
  if (name && name in THEMES) return THEMES[name as ThemeName];
  return THEMES.meadow;
}
