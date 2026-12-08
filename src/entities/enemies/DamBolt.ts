import Phaser from 'phaser';
import { TEX } from '@/core/textures';
import { Walker } from '@/entities/enemies/Walker';
import type { GameScene } from '@/scenes/GameScene';

/** Rest between hops, ms. Keeps the rhythm slow enough to read. */
const HOP_GAP_MS = 620;
/** The visible wind-up before a hop, ms. */
const CROUCH_MS = 240;
/** Lift-off speed, px/s. */
const HOP_VELOCITY = 520;
/** Forward speed while in the air, px/s. */
const HOP_DRIFT = 92;
/** How far ahead we check for a landing tile, px. */
const LANDING_PROBE = 62;

type Phase = 'idle' | 'crouch' | 'air';

/**
 * A "Dam-er Bolt": a brass bolt with a price-hike tag.
 *
 * It does not patrol — it hops in a steady rhythm. Every hop is preceded by a
 * visible squash and a gold tint, so the player can time a jump or a stomp.
 * Before committing to a hop it probes the landing tile; if there is no floor
 * there it turns around or stays put, so it never hops into a pit.
 */
export class DamBolt extends Walker {
  private phase: Phase = 'idle';
  private nextHop = 0;
  private crouchUntil = 0;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y);
    this.setTexture(TEX.damBolt);
    this.stop();
    this.body.setSize(22, 24);
    this.body.setOffset(5, 8);
    this.points = 140;
    scene.groups.enemies.add(this);
  }

  protected override tick(time: number): void {
    if (this.phase === 'idle') {
      this.setVelocityX(0);
      if (this.nextHop === 0) this.nextHop = time + 700;
      if (time < this.nextHop) return;

      if (!this.turnToSafeSide()) {
        this.nextHop = time + 400;
        return;
      }
      this.phase = 'crouch';
      this.crouchUntil = time + CROUCH_MS;
      this.setTint(0xffd166);
      this.scene.tweens.add({
        targets: this,
        scaleX: 1.16,
        scaleY: 0.68,
        duration: CROUCH_MS,
        ease: 'Quad.easeOut',
      });
      return;
    }

    if (this.phase === 'crouch') {
      this.setVelocityX(0);
      if (time < this.crouchUntil) return;
      this.scene.tweens.killTweensOf(this);
      this.setScale(1, 1);
      this.clearTint();
      this.setVelocity(this.dir * HOP_DRIFT, -HOP_VELOCITY);
      this.phase = 'air';
      return;
    }

    // Airborne: land, then rest before the next, perfectly timed hop.
    this.setFlipX(this.dir > 0);
    if (!this.body.blocked.down) return;
    this.phase = 'idle';
    this.nextHop = time + HOP_GAP_MS;
    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;
  }

  /** Pick a direction with a real landing tile. Returns false if neither works. */
  private turnToSafeSide(): boolean {
    if (this.canLand(this.dir)) return true;
    if (this.canLand(-this.dir)) {
      this.dir *= -1;
      return true;
    }
    return false;
  }

  private canLand(dir: number): boolean {
    if (this.body.blocked.left && dir < 0) return false;
    if (this.body.blocked.right && dir > 0) return false;
    const level = (this.scene as GameScene).level;
    if (!level) return true;
    const x = this.x + dir * LANDING_PROBE;
    const footY = this.body.bottom + 6;
    return level.isStandableAt(x, footY) || this.platformUnder(x, footY);
  }
}
