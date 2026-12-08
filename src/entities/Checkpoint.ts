import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A roadside tea stall that records a respawn point.
 *
 * The body is a pure sensor: all four collision faces are switched off, so the
 * player walks straight through it, but Arcade's `overlap` still fires. Once
 * lit it stays lit for the rest of the attempt — touching it again does not
 * replay the toast or the chime.
 */
export class Checkpoint extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  lit = false;
  private glow?: Phaser.GameObjects.Ellipse;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.checkpoint);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.items);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(26, 40);
    this.body.setOffset(3, 4);
    // Keep the default checkCollision faces. GameScene uses `overlap`, which
    // never separates, so the player still walks through. Disabling the faces
    // makes Phaser's GetOverlapX/Y report zero overlap whenever either body is
    // moving (e.g. a player jumping past the stall), so activation is missed.

    scene.groups.checkpoints.add(this);
  }

  /** Returns true only the first time the player reaches the stall. */
  activate(): boolean {
    if (this.lit) return false;
    this.lit = true;

    this.glow = this.scene.add
      .ellipse(this.x, this.y + 12, 40, 14, 0x7ef2d0, 0.32)
      .setDepth(this.depth - 1);
    this.scene.tweens.add({
      targets: this.glow,
      scaleX: 1.25,
      scaleY: 1.25,
      alpha: 0.12,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.scene.tweens.add({
      targets: this,
      y: this.y - 4,
      duration: 220,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    return true;
  }
}
