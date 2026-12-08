import Phaser from 'phaser';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/**
 * The simplest enemy: walks, turns at walls, turns at ledges.
 *
 * It queries the level's standable grid instead of raycasting, which is cheap
 * and easy to reason about. One-way platforms count as floor, and a moving
 * platform under the probe counts too — without that, a patrol on either would
 * flip direction every frame and vibrate in place.
 *
 * Copy this class to make your own patrol enemy.
 */
export class Walker extends Enemy {
  protected dir = -1;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.walker, 0);
    this.body.setSize(24, 26);
    this.body.setOffset(4, 6);
    this.speed = 62;
    this.play('walker-walk');
    scene.groups.enemies.add(this);
  }

  protected tick(_time: number, _delta: number): void {
    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;

    // Look one body-width ahead, at foot level. No floor there? Turn around.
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
  }

  /** Is a moving platform under the probe point? Those are not in the grid. */
  protected platformUnder(px: number, py: number): boolean {
    const scene = this.scene as GameScene;
    if (!scene.groups?.platforms) return false;
    for (const child of scene.groups.platforms.getChildren()) {
      const body = (child as Phaser.GameObjects.GameObject & { body?: Phaser.Physics.Arcade.Body }).body;
      if (!body || !body.enable) continue;
      if (px >= body.left && px <= body.right && py >= body.top - 4 && py <= body.bottom + 10) {
        return true;
      }
    }
    return false;
  }
}
