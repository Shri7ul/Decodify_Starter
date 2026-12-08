/**
 * Stomp rules, kept free of Phaser so they can be unit tested.
 *
 * A landing counts when the player was above the enemy on the previous frame,
 * however slowly they are falling. Touching the enemy from the side or from
 * below is a hit, not a stomp.
 */

/** How far past the enemy's top the player may already be and still count. */
export const STOMP_TOLERANCE = 14;

export interface StompFrame {
  /** Player vertical speed in px/s. Positive is falling. */
  velocityY: number;
  /** Player body bottom on the previous frame, px. */
  previousBottom: number;
  /** Player body bottom now, px. */
  bottom: number;
  /** Enemy body top now, px. */
  enemyTop: number;
}

export function isStomp({ velocityY, previousBottom, bottom, enemyTop }: StompFrame): boolean {
  // Rising into an enemy is always a hit.
  if (velocityY < -20) return false;
  // Already level with (or below) the enemy's top last frame: side contact.
  if (previousBottom > enemyTop + STOMP_TOLERANCE) return false;
  // Must actually be touching the enemy now.
  return bottom >= enemyTop - STOMP_TOLERANCE;
}
