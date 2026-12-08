import { describe, expect, it } from 'vitest';
import { STOMP_TOLERANCE, isStomp } from '@/systems/stomp';

const enemyTop = 470;

describe('isStomp', () => {
  it('counts a fast landing from above', () => {
    expect(isStomp({ velocityY: 420, previousBottom: 440, bottom: 474, enemyTop })).toBe(true);
  });

  it('counts a slow landing from above', () => {
    expect(isStomp({ velocityY: 5, previousBottom: 462, bottom: 470, enemyTop })).toBe(true);
  });

  it('counts a zero-speed landing from above', () => {
    expect(isStomp({ velocityY: 0, previousBottom: 466, bottom: 472, enemyTop })).toBe(true);
  });

  it('counts when the previous frame was already slightly past the top', () => {
    expect(
      isStomp({
        velocityY: 30,
        previousBottom: enemyTop + STOMP_TOLERANCE - 1,
        bottom: enemyTop + 20,
        enemyTop,
      }),
    ).toBe(true);
  });

  it('rejects rising into an enemy', () => {
    expect(isStomp({ velocityY: -300, previousBottom: 500, bottom: 476, enemyTop })).toBe(false);
  });

  it('rejects side contact on flat ground', () => {
    // Player standing next to the enemy: its bottom is near the enemy's bottom.
    expect(isStomp({ velocityY: 0, previousBottom: 496, bottom: 496, enemyTop })).toBe(false);
  });

  it('rejects a body that was already level with the enemy last frame', () => {
    expect(
      isStomp({ velocityY: 260, previousBottom: enemyTop + STOMP_TOLERANCE + 1, bottom: 500, enemyTop }),
    ).toBe(false);
  });
});
