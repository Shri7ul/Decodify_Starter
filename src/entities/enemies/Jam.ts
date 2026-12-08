import { TEX } from '@/core/textures';
import { Walker } from '@/entities/enemies/Walker';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A jam: a wide, slow block of traffic that owns its stretch of road.
 *
 * It patrols like a walker but is much heavier, so stomping it throws the
 * player noticeably higher than a normal enemy — that bounce is the point: it
 * is a moving launch pad to clear a cluster of trouble.
 */
export class Jam extends Walker {
  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y);
    this.setTexture(TEX.jam);
    this.stop();
    this.body.setSize(40, 26);
    this.body.setOffset(4, 6);
    this.speed = 26;
    this.points = 150;
    this.stompBounce = 660;
    scene.groups.enemies.add(this);
  }
}
