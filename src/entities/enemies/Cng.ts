import Phaser from 'phaser';
import { TEX } from '@/core/textures';
import { Walker } from '@/entities/enemies/Walker';
import type { GameScene } from '@/scenes/GameScene';

/** Horizontal reach of the charge, px. */
const RANGE_X = 230;
/** The player must be roughly on the same level, px. */
const RANGE_Y = 56;
/** Wind-up before the dash, ms. */
const TELEGRAPH_MS = 500;
/** Dash speed, px/s. */
const DASH_SPEED = 330;
/** Longest dash, ms. */
const DASH_MS = 420;
/** Rest after a dash, ms. */
const COOLDOWN_MS = 900;

type Phase = 'patrol' | 'telegraph' | 'dash' | 'cooldown';

/**
 * A CNG that charges.
 *
 * It patrols, and when the player is in front, within range and at a similar
 * height it winds up for half a second — flashing and showing a "!" — then
 * dashes. It refuses to dash (and stops a dash) at a wall or a ledge, so it
 * can never drive into a pit or through geometry. Stompable like anything else.
 */
export class Cng extends Walker {
  private phase: Phase = 'patrol';
  private until = 0;
  private mark?: Phaser.GameObjects.Text;
  private blink?: Phaser.Tweens.Tween;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y);
    this.setTexture(TEX.cng);
    this.stop();
    this.body.setSize(34, 24);
    this.body.setOffset(3, 4);
    this.speed = 55;
    this.points = 200;
    scene.groups.enemies.add(this);
    this.once('destroy', () => this.mark?.destroy());
  }

  protected override tick(time: number): void {
    if (this.phase === 'patrol') {
      this.patrol(time);
      return;
    }

    if (this.phase === 'telegraph') {
      this.setVelocityX(0);
      if (time >= this.until) this.startDash(time);
      return;
    }

    if (this.phase === 'dash') {
      if (time >= this.until || !this.safeToDash()) {
        this.startCooldown(time);
      } else {
        this.setVelocityX(this.dir * DASH_SPEED);
      }
      return;
    }

    this.setVelocityX(0);
    if (time >= this.until) this.phase = 'patrol';
  }

  private patrol(time: number): void {
    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;

    const level = (this.scene as GameScene).level;
    if (level) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 4);
      const footY = this.body.bottom + 4;
      if (!level.isStandableAt(aheadX, footY) && !this.platformUnder(aheadX, footY)) {
        this.dir *= -1;
      }
    }

    this.setVelocityX(this.dir * this.speed);
    this.setFlipX(this.dir > 0);
    this.maybeCharge(time);
  }

  private maybeCharge(time: number): void {
    const player = (this.scene as GameScene).player;
    if (!player || player.dead) return;

    const dx = player.x - this.x;
    if (dx * this.dir <= 0) return;
    if (Math.abs(dx) > RANGE_X) return;
    if (Math.abs(player.y - this.y) > RANGE_Y) return;
    if (!this.safeToDash()) return;

    this.phase = 'telegraph';
    this.until = time + TELEGRAPH_MS;
    this.setVelocityX(0);
    this.setTint(0xffd166);

    this.blink = this.scene.tweens.add({
      targets: this,
      alpha: { from: 1, to: 0.45 },
      duration: 110,
      yoyo: true,
      repeat: 3,
    });

    this.mark?.destroy();
    this.mark = this.scene.add
      .text(this.x, this.y - 26, '!', {
        fontFamily: '"Trebuchet MS", system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffd166',
        stroke: '#241a12',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(this.depth + 1);
  }

  private startDash(time: number): void {
    this.phase = 'dash';
    this.until = time + DASH_MS;
    this.blink?.stop();
    this.blink = undefined;
    this.setAlpha(1);
    this.clearTint();
    this.mark?.destroy();
    this.mark = undefined;
    this.setVelocityX(this.dir * DASH_SPEED);
  }

  private startCooldown(time: number): void {
    this.phase = 'cooldown';
    this.until = time + COOLDOWN_MS;
    this.setVelocityX(0);
    this.setAlpha(1);
    this.clearTint();
    this.mark?.destroy();
    this.mark = undefined;
  }

  /** A wall, or no floor one step ahead, cancels the charge. */
  private safeToDash(): boolean {
    const level = (this.scene as GameScene).level;
    if (!level) return false;
    if (this.body.blocked.left || this.body.blocked.right) return false;
    const aheadX = this.x + this.dir * (this.body.halfWidth + 8);
    const footY = this.body.bottom + 6;
    return level.isStandableAt(aheadX, footY) || this.platformUnder(aheadX, footY);
  }
}
