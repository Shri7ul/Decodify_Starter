import { describe, expect, it } from 'vitest';
import { gatesForChannel, openChannel, resetChannels } from '@/systems/channels';
import { validateLevel } from '@/utils/validateLevel';

const baseLevel = (objects: unknown[]) => ({
  id: '1-3',
  world: 1,
  name: 'Ghat',
  playerStart: { x: 1, y: 1 },
  legend: { '#': 'solid' },
  map: ['#########', '#.......#', '#########'],
  objects,
});

describe('gate channel validation', () => {
  it('accepts a gate with a matching switch', () => {
    const errors = validateLevel(
      baseLevel([
        { type: 'gate', x: 5, y: 1, channel: 'ghat' },
        { type: 'adda.switch', x: 2, y: 1, channel: 'ghat' },
        { type: 'goal', x: 7, y: 1 },
      ]),
    ).errors;
    expect(errors).toEqual([]);
  });

  it('rejects a gate with no switch, or missing channels', () => {
    const errors = validateLevel(
      baseLevel([
        { type: 'gate', x: 5, y: 1, channel: 'ghat' },
        { type: 'adda.switch', x: 2, y: 1 },
        { type: 'goal', x: 7, y: 1 },
      ]),
    ).errors.join('\n');
    expect(errors).toContain('no matching adda.switch');
    expect(errors).toContain('non-empty `channel`');
  });
});

const gates = [
  { channel: 'north' },
  { channel: 'south' },
  { channel: 'north' },
];

describe('channels', () => {
  it('matches every gate on the same channel', () => {
    expect(gatesForChannel(gates, 'north')).toEqual([gates[0], gates[2]]);
  });

  it('returns nothing for a channel with no gates', () => {
    expect(gatesForChannel(gates, 'east')).toEqual([]);
  });

  it('opens a matching channel exactly once', () => {
    const first = openChannel(resetChannels(), gates, 'north');
    expect(first.newlyOpened).toEqual(['north']);
    expect([...first.opened]).toEqual(['north']);

    const second = openChannel(first.opened, gates, 'north');
    expect(second.newlyOpened).toEqual([]);
    expect([...second.opened]).toEqual(['north']);
  });

  it('ignores an empty channel or a channel with no gates', () => {
    const empty = openChannel(resetChannels(), gates, '');
    expect(empty.newlyOpened).toEqual([]);
    expect(empty.opened.size).toBe(0);

    const missing = openChannel(resetChannels(), gates, 'east');
    expect(missing.newlyOpened).toEqual([]);
    expect(missing.opened.size).toBe(0);
  });

  it('resets to an empty state', () => {
    const opened = openChannel(resetChannels(), gates, 'south').opened;
    expect([...opened]).toEqual(['south']);
    expect([...resetChannels()]).toEqual([]);
  });
});
