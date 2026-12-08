import { describe, expect, it } from 'vitest';
import { NETAR_FALLBACK_LINES } from '@/content/netar';
import {
  buildNetarPrompt,
  fallbackNetarLines,
  filterNetarLines,
  NETAR_UI_TIMEOUT_MS,
} from '@/systems/netar';

describe('Netar output filter', () => {
  it('keeps short clean lines and strips list markers', () => {
    expect(filterNetarLines(['- Bhai, ei road ta khali!', '  * Chai khao  '])).toEqual([
      'Bhai, ei road ta khali!',
      'Chai khao',
    ]);
  });

  it('rejects empty, digits-only and over-long lines', () => {
    expect(filterNetarLines(['', '   ', '12345', 'x'.repeat(121)])).toEqual([]);
  });

  it('rejects URLs, banned names and real-world references', () => {
    expect(
      filterNetarLines([
        'Dekho https://example.com',
        'Sheikh kotha bolchhen',
        'Party-r speech sesh',
        'Amar chai thanda hoye jayche',
      ]),
    ).toEqual(['Amar chai thanda hoye jayche']);
  });

  it('returns nothing for null, empty or fully filtered output', () => {
    expect(filterNetarLines(null)).toEqual([]);
    expect(filterNetarLines([])).toEqual([]);
    expect(filterNetarLines(['http://bad.example'])).toEqual([]);
  });

  it('caps the number of lines at three', () => {
    expect(filterNetarLines(['one', 'two', 'three', 'four', 'five'])).toEqual(['one', 'two', 'three']);
  });
});

describe('Netar fallback choice', () => {
  it('always returns three authored lines', () => {
    const chosen = fallbackNetarLines(0, 0);
    expect(chosen).toHaveLength(3);
    for (const line of chosen) expect(NETAR_FALLBACK_LINES).toContain(line);
  });

  it('is deterministic and varies with deaths and elapsed seconds', () => {
    expect(fallbackNetarLines(2, 30)).toEqual(fallbackNetarLines(2, 30));
    expect(fallbackNetarLines(0, 0)).not.toEqual(fallbackNetarLines(2, 30));
    expect(fallbackNetarLines(0, 0)).not.toEqual(fallbackNetarLines(0, 120));
  });

  it('clamps invalid context values', () => {
    expect(fallbackNetarLines(-5, Number.NaN)).toEqual(fallbackNetarLines(0, 0));
  });
});

describe('Netar prompt and timeout', () => {
  it('includes the level, death count and elapsed seconds', () => {
    const { system, prompt } = buildNetarPrompt({ levelName: 'Launch Ghat', deaths: 2, elapsedSeconds: 37 });
    expect(prompt).toContain('Launch Ghat');
    expect(prompt).toContain('2');
    expect(prompt).toContain('37');
    expect(system).toMatch(/no real people/i);
    expect(system).toMatch(/no URLs/i);
  });

  it('uses our own short deadline, not the client default', () => {
    expect(NETAR_UI_TIMEOUT_MS).toBeGreaterThanOrEqual(4_000);
    expect(NETAR_UI_TIMEOUT_MS).toBeLessThanOrEqual(6_000);
  });
});
