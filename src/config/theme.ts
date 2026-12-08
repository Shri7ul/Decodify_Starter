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
  // Hazy Dhaka daytime: warm dust in the air, muted ground so the hero's
  // orange, the walkers' purple and the coins stay readable on top.
  jam: {
    sky: 0xc9c1ac,
    hillFar: 0xa89d85,
    hillNear: 0x7c7259,
    cloud: 0xf0e7d4,
    accent: 0xa8612f,
  },
  // Warm market light, muted stalls behind the play field. Gold coins, white
  // tenders, the orange hero and the red Dam-er Bolt all stay readable.
  bazaar: {
    sky: 0xe4d2ad,
    hillFar: 0xc0a678,
    hillNear: 0x92764d,
    cloud: 0xfff3d8,
    accent: 0xc2552f,
  },
  // River ghat: cool water light, muted far bank. Gold coins, white Tenders,
  // the orange hero and the red HARTAL shutters stay easy to pick out.
  river: {
    sky: 0x8fd0e0,
    hillFar: 0x6fa8bf,
    hillNear: 0x4e7f9c,
    cloud: 0xf0fbff,
    accent: 0x2f7f9c,
  },
};

export function resolveTheme(name?: string): Theme {
  if (name && name in THEMES) return THEMES[name as ThemeName];
  return THEMES.meadow;
}
