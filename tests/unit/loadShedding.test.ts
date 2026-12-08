import { describe, expect, it } from 'vitest';
import { phaseAt } from '@/systems/loadShedding';
import { validateLevel } from '@/utils/validateLevel';

const config = { fromX: 40, onMs: 1000, warnMs: 400, darkMs: 600 };

describe('phaseAt', () => {
  it('is on until the exact end of onMs', () => {
    expect(phaseAt(0, config)).toBe('on');
    expect(phaseAt(999, config)).toBe('on');
  });

  it('starts warn exactly at onMs and ends it exactly at onMs + warnMs', () => {
    expect(phaseAt(1000, config)).toBe('warn');
    expect(phaseAt(1399, config)).toBe('warn');
    expect(phaseAt(1400, config)).toBe('dark');
  });

  it('stays dark to the end of the cycle, then wraps to on', () => {
    expect(phaseAt(1999, config)).toBe('dark');
    expect(phaseAt(2000, config)).toBe('on');
    expect(phaseAt(2005, config)).toBe('on');
    expect(phaseAt(4000, config)).toBe('on');
  });

  it('handles zero-length on and warn phases', () => {
    const immediate = { fromX: 0, onMs: 0, warnMs: 0, darkMs: 500 };
    expect(phaseAt(0, immediate)).toBe('dark');
    expect(phaseAt(499, immediate)).toBe('dark');
    expect(phaseAt(500, immediate)).toBe('dark');
  });

  it('does not break on negative elapsed time', () => {
    expect(phaseAt(-1, config)).toBe('dark');
    expect(phaseAt(-2000, config)).toBe('on');
  });
});

describe('loadShedding validation', () => {
  const level = (loadShedding: unknown) => ({
    id: '1-1',
    world: 1,
    name: 'Test',
    playerStart: { x: 1, y: 1 },
    legend: { '#': 'solid' },
    map: ['#####', '#...#', '#####'],
    objects: [{ type: 'goal', x: 3, y: 1 }],
    loadShedding,
  });

  it('accepts a well-formed config', () => {
    expect(validateLevel(level({ ...config, fromX: 2 })).errors).toEqual([]);
  });

  it('rejects a non-object config', () => {
    expect(validateLevel(level(42)).errors.join('\n')).toContain('must be an object');
  });

  it('rejects missing and non-finite timings', () => {
    const errors = validateLevel(level({ fromX: 0, onMs: 'x', warnMs: 200 })).errors.join('\n');
    expect(errors).toContain('onMs');
    expect(errors).toContain('darkMs');
  });

  it('rejects an out-of-map zone and a non-positive dark phase', () => {
    const errors = validateLevel(level({ fromX: 99, onMs: 100, warnMs: 100, darkMs: 0 })).errors.join('\n');
    expect(errors).toContain('fromX');
    expect(errors).toContain('darkMs');
  });
});
