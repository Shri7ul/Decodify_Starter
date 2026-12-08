/** UI-only palettes. Gameplay colours live in config/theme.ts. */
export interface UiPalette {
  panel: number;
  accent: number;
  accentText: string;
  toast: string;
  pauseTint: number;
  bannerSub: string;
  resultLine: string;
  glyph: string;
}

const DEFAULT: UiPalette = {
  panel: 0x0b1220,
  accent: 0xffd166,
  accentText: '#ffe9a8',
  toast: '#0b1220dd',
  pauseTint: 0x05080d,
  bannerSub: 'Ready?',
  resultLine: 'Well played!',
  glyph: '>',
};

const PALETTES: Record<string, UiPalette> = {
  '1-1': {
    panel: 0x3a2a18,
    accent: 0xe08a3c,
    accentText: '#ffd8a8',
    toast: '#3a2a18ee',
    pauseTint: 0x24170d,
    bannerSub: 'Office-e late hobe...',
    resultLine: 'Office-e pouchhe gelam!',
    glyph: '>>',
  },
  '1-2': {
    panel: 0x4b1c16,
    accent: 0xffcc33,
    accentText: '#ffe680',
    toast: '#4b1c16ee',
    pauseTint: 0x2a0f0b,
    bannerSub: 'Dam beshi, dhoirjo kom',
    resultLine: 'Boro dam-er moddhe-o bachlam!',
    glyph: '#',
  },
  '1-3': {
    panel: 0x0b2c3c,
    accent: 0x6fe0d0,
    accentText: '#b9fff4',
    toast: '#0b2c3cee',
    pauseTint: 0x04161f,
    bannerSub: 'Launch chhere dibe, tara-tari!',
    resultLine: 'Launch dhore feller!',
    glyph: '~',
  },
};

/** Safe fallback for unknown levels, themes and future content. */
export function uiPalette(levelId?: string): UiPalette {
  return levelId && levelId in PALETTES ? PALETTES[levelId] : DEFAULT;
}
