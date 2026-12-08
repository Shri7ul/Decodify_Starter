import { NETAR_FALLBACK_LINES } from '@/content/netar';

/** Our own deadline. The AI client's internal deadline is 25 s; this one is not. */
export const NETAR_UI_TIMEOUT_MS = 5_000;

const MAX_CHARS = 120;
const MAX_WORDS = 22;
const MAX_LINES = 3;

/** Real names, parties, brands, offices and harm words are never shown. */
const BANNED_WORDS: readonly string[] = [
  'sheikh',
  'hasina',
  'khaleda',
  'awami',
  'bnp',
  'jamayat',
  'jatiya party',
  'modi',
  'trump',
  'biden',
  'putin',
  'zelensky',
  'gandhi',
  'nehru',
  'president',
  'minister',
  'election',
  'parliament',
  'party',
  'war',
  'bomb',
  'kill',
  'murder',
  'violence',
  'apple',
  'google',
  'microsoft',
  'coca-cola',
  'pepsi',
  'nike',
  'samsung',
  'facebook',
  'instagram',
  'youtube',
  'twitter',
  'chatgpt',
  'claude',
  'elevenlabs',
  'openai',
];

/**
 * Reject unsafe or malformed model output. Returns at most three usable lines;
 * an empty array means "use the authored fallback".
 */
export function filterNetarLines(lines: readonly string[] | null | undefined): string[] {
  if (!lines || lines.length === 0) return [];

  const accepted: string[] = [];
  for (const raw of lines) {
    if (typeof raw !== 'string') continue;
    const line = raw
      .replace(/^\s*[-*\d.)\]]+\s*/, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (line.length === 0 || line.length > MAX_CHARS) continue;
    if (/^\d+$/.test(line)) continue;
    if (/https?:\/\/|www\.|\b[a-z0-9-]+\.(com|io|net|org|ai|co)\b/i.test(line)) continue;
    if (line.split(' ').length > MAX_WORDS) continue;
    const lower = line.toLowerCase();
    if (BANNED_WORDS.some((word) => lower.includes(word))) continue;

    accepted.push(line);
    if (accepted.length === MAX_LINES) break;
  }
  return accepted;
}

/**
 * Deterministic fallback choice from the authored lines. The seed comes from
 * the current run's death count and elapsed seconds, so a reply feels tied to
 * the moment without depending on randomness or a server.
 */
export function fallbackNetarLines(deaths: number, elapsedSeconds: number): string[] {
  const safeDeaths = Number.isFinite(deaths) ? Math.max(0, Math.floor(deaths)) : 0;
  const safeSeconds = Number.isFinite(elapsedSeconds) ? Math.max(0, Math.floor(elapsedSeconds)) : 0;
  const seed = safeDeaths * 7 + Math.floor(safeSeconds / 10);
  const total = NETAR_FALLBACK_LINES.length;
  return [
    NETAR_FALLBACK_LINES[seed % total],
    NETAR_FALLBACK_LINES[(seed + 5) % total],
    NETAR_FALLBACK_LINES[(seed + 10) % total],
  ];
}

export interface NetarContext {
  levelName: string;
  deaths: number;
  elapsedSeconds: number;
}

/** Short, constrained prompt: one fictional line, no real-world references. */
export function buildNetarPrompt(context: NetarContext): { system: string; prompt: string } {
  const system = [
    'You write one short funny line for a fictional, generic character called a neta in a 2D platformer.',
    'No real people, political parties, brands, countries, news events, violence or tragedy.',
    'Bangla in English letters is welcome. One line, at most 12 words, no quotes, no numbering, no URLs.',
  ].join(' ');
  const prompt = [
    `Level: ${context.levelName}.`,
    `Lives lost so far: ${context.deaths}.`,
    `Seconds since the level began: ${context.elapsedSeconds}.`,
    'Give the player one brief, harmless, humorous line of encouragement.',
  ].join(' ');
  return { system, prompt };
}
