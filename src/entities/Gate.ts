import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A HARTAL shutter: a static solid barrier tied to a channel.
 *
 * Opening it fades the whole sprite and switches the static body off, so the
 * gap becomes passable. Closing it (on death, for gates opened after the last
 * checkpoint) restores both.
 */
export class Gate extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly channel: string;
  private isOpen = false;

  constructor(scene: GameScene, x: number, y: number, channel: string) {
    super(scene, x, y, TEX.gate);
    this.channel = channel;
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.hazards + 1);
    scene.groups.gates.add(this);
    this.body.setSize(64, 224);
  }

  get opened(): boolean {
    return this.isOpen;
  }

  open(): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({ targets: this, alpha: 0, duration: 360, ease: 'Quad.easeOut' });
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.scene.tweens.killTweensOf(this);
    this.setAlpha(1);
    this.body.enable = true;
  }
}
