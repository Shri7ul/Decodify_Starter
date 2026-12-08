import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { uiPalette } from '@/config/uiTheme';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';

/**
 * Heads-up display, running as a parallel scene above the game.
 *
 * It listens to the event bus rather than reaching into GameScene. That keeps
 * the HUD replaceable: delete this file and the game still runs.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private tenderText?: Phaser.GameObjects.Text;
  private tenderTotal = 0;
  private toast!: Phaser.GameObjects.Text;
  private toastTimer?: Phaser.Time.TimerEvent;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string; showIntro?: boolean }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    this.toastTimer = undefined;
    const palette = uiPalette(this.levelId);
    // Scenes are reused: `create` runs again on every level start. The Tender
    // counter is only built for levels that contain one, so without this reset
    // a level without Tenders would keep the previous level's destroyed Text
    // and `refreshStats()` would throw, aborting the whole HUD.
    this.tenderText = undefined;
    this.tenderTotal = 0;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 54, palette.panel, 0.82)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    // River levels get a subtle foam ripple under the HUD bar.
    if (this.levelId === '1-3') {
      for (let i = 0; i < 18; i += 1) {
        this.add
          .rectangle(12 + i * 54, 57 + (i % 2) * 2, 34, 2, 0xf0fbff, 0.42)
          .setScrollFactor(0)
          .setDepth(DEPTH.hud - 1);
      }
    }

    this.add.image(30, 27, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(48, 27, '', { fontFamily: GAME.FONT, fontSize: '18px', color: palette.accentText })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(136, 27, '', { fontFamily: GAME.MONO, fontSize: '14px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    // The Tender counter only exists in levels that actually contain one, and
    // it shows progress ("1/3") so the completion bonus is discoverable.
    this.tenderTotal = (level?.objects ?? []).filter((object) => object.type === 'tender').length;
    if (this.tenderTotal > 0) {
      this.add.image(266, 27, TEX.tender).setScrollFactor(0).setDepth(DEPTH.hud);
      this.tenderText = this.add
        .text(284, 27, '', {
          fontFamily: GAME.MONO,
          fontSize: '14px',
          color: this.levelId === '1-2' ? '#3a1c0a' : '#7ef2d0',
          backgroundColor: this.levelId === '1-2' ? '#ffd166' : undefined,
          padding: this.levelId === '1-2' ? { x: 6, y: 3 } : undefined,
        })
        .setOrigin(0, 0.5)
        .setDepth(DEPTH.hud);
    }

    this.add
      .text(GAME.WIDTH / 2, 16, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '17px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.add
      .text(GAME.WIDTH - 96, 7, level?.name ?? '', {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        color: palette.accentText,
      })
      .setOrigin(1, 0)
      .setDepth(DEPTH.hud);

    this.livesText = this.add
      .text(GAME.WIDTH - 62, 27, '', { fontFamily: GAME.FONT, fontSize: '20px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH - 24, 27, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    this.toast = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 74, '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#ffffff',
        backgroundColor: palette.toast,
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 620 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.refreshStats();
    if (data.showIntro && level) this.showIntroBanner(palette, level.name);

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('tenders:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('toast', ({ text }) => this.showToast(text)),
    );

    if (level?.hint) {
      this.time.delayedCall(400, () => this.showToast(level.hint ?? ''));
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this);
    }

    this.events.once('shutdown', () => {
      this.toastTimer?.remove();
      this.toastTimer = undefined;
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  /** Non-blocking level intro: fades in and out without touching input. */
  private showIntroBanner(
    palette: ReturnType<typeof uiPalette>,
    name: string,
  ): void {
    const y = 118;
    const plate = this.add
      .rectangle(GAME.WIDTH / 2, y, 520, 86, palette.panel, 0.94)
      .setStrokeStyle(2, palette.accent, 0.9)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 2)
      .setAlpha(0);
    const title = this.add
      .text(GAME.WIDTH / 2, y - 17, name, {
        fontFamily: GAME.FONT,
        fontSize: '28px',
        fontStyle: 'bold',
        color: palette.accentText,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 3)
      .setAlpha(0);
    const sub = this.add
      .text(GAME.WIDTH / 2, y + 19, palette.bannerSub, {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 3)
      .setAlpha(0);
    const group = [plate, title, sub];
    this.tweens.add({
      targets: group,
      alpha: 1,
      duration: 240,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.time.delayedCall(950, () => {
          this.tweens.add({
            targets: group,
            alpha: 0,
            duration: 300,
            onComplete: () => group.forEach((object) => object.destroy()),
          });
        });
      },
    });
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    this.tenderText?.setText(
      this.levelId === '1-2'
        ? `Tender ${gameState.levelTenders}/${this.tenderTotal}`
        : `${gameState.levelTenders}/${this.tenderTotal}`,
    );
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, gameState.maxLives - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private showToast(text: string): void {
    // A new toast owns the fade timer: the previous toast's pending fade must
    // not cut this one short.
    this.toastTimer?.remove();
    this.toastTimer = undefined;
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.toastTimer = this.time.delayedCall(4200, () => {
          this.toastTimer = undefined;
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
