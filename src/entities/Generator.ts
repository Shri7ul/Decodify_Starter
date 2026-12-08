import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A portable generator in a load-shedding zone. Picking one up restores the
 * lights for a few seconds. It has its own group and handler so it cannot be
 * confused with a coin or a Tender.
 */
export class Generator extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  collected = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.generator);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.items + 1);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(22, 22);
    this.body.setOffset(3, 3);
    scene.groups.generators.add(this);

    scene.tweens.add({
      targets: this,
      y: y - 4,
      duration: 620,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  collect(): boolean {
    if (this.collected) return false;
    this.collected = true;
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scale: 1.6,
      duration: 220,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
