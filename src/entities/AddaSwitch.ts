import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A roadside "adda" switch. Touching it opens every HARTAL gate on the same
 * channel. The body is a pure sensor: overlap fires, but nobody is blocked.
 */
export class AddaSwitch extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  readonly channel: string;
  triggered = false;

  constructor(scene: GameScene, x: number, y: number, channel: string) {
    super(scene, x, y, TEX.addaSwitch);
    this.channel = channel;
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.items + 2);
    scene.groups.switches.add(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(22, 22);
    this.body.setOffset(3, 3);
    this.body.checkCollision.up = false;
    this.body.checkCollision.down = false;
    this.body.checkCollision.left = false;
    this.body.checkCollision.right = false;

    scene.tweens.add({
      targets: this,
      y: y - 3,
      duration: 560,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
