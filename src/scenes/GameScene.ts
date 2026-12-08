import Phaser from 'phaser';
import { aiConfigured, askLines } from '@/ai/client';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';

/** Last level started in this page session; used only to gate the intro banner. */
let lastStartedLevelId = '';

import { TEX } from '@/core/textures';
import { openChannel, resetChannels } from '@/systems/channels';
import { createPlayer } from '@/content/player';
import type { AddaSwitch } from '@/entities/AddaSwitch';
import type { Checkpoint } from '@/entities/Checkpoint';
import type { Gate } from '@/entities/Gate';
import type { Coin } from '@/entities/Coin';
import type { Enemy } from '@/entities/Enemy';
import type { Generator } from '@/entities/Generator';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { Spring } from '@/entities/Spring';
import type { Tender } from '@/entities/Tender';
import { getLevel, nextLevel } from '@/levels/worlds';
import { audio } from '@/systems/Audio';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { phaseAt, type ShedPhase } from '@/systems/loadShedding';
import {
  buildNetarPrompt,
  fallbackNetarLines,
  filterNetarLines,
  NETAR_UI_TIMEOUT_MS,
} from '@/systems/netar';
import { save } from '@/systems/SaveManager';
import { playSfx } from '@/systems/sfx';
import { isStomp } from '@/systems/stomp';
import { stopVoice } from '@/systems/voice';
import { TuningPanel } from '@/ui/TuningPanel';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  tenders: Phaser.Physics.Arcade.Group;
  checkpoints: Phaser.Physics.Arcade.Group;
  generators: Phaser.Physics.Arcade.Group;
  gates: Phaser.Physics.Arcade.StaticGroup;
  switches: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
}

interface GameSceneData {
  levelId?: string;
}

/**
 * The level scene: builds the world, owns the player, and resolves every
 * interaction (collect, stomp, hurt, bounce, finish).
 *
 * Deliberately flat — you can read it top to bottom. Systems live in
 * `src/systems` so this file stays about *rules*, not plumbing.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;

  private finished = false;
  private dying = false;
  /** Where a lost life puts the player back: level start until a stall is lit. */
  private respawn = { x: 0, y: 0 };
  /** How many Tenders this level contains; drives the completion bonus. */
  private tenderTotal = 0;
  private tuning?: TuningPanel;
  /** Player body bottom on the previous frame, for the stomp rule. */
  private prevPlayerBottom = 0;
  /** Last-seen platform positions, so we can compute their per-frame motion. */
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();

  // Load shedding. All of these are per-run and reset in create()/killPlayer().
  private shedElapsed = 0;
  private shedPhase: ShedPhase = 'on';
  private shedBoostUntil = 0;
  private shedHintShown = false;
  private shade?: Phaser.GameObjects.Image;

  // HARTAL gate channels. Snapshot = state at the last live checkpoint.
  private openedChannels = resetChannels();
  private gateSnapshot = resetChannels();

  // AI Netar. The token is replaced on every create(), restart, level change,
  // death and completion, so a late reply can never write into a newer attempt.
  private netarToken: object = {};
  private netarDeaths = 0;
  private levelStartedAt = 0;

  /** Music ducks while the pause overlay is open, whoever opened it. */
  private onScenePause = (): void => audio.duck(true);
  private onSceneResume = (): void => audio.duck(false);

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.finished = false;
    this.dying = false;
    this.tenderTotal = (def.objects ?? []).filter((object) => object.type === 'tender').length;
    this.platformPrev.clear();
    this.shedElapsed = 0;
    this.shedPhase = 'on';
    this.shedBoostUntil = 0;
    this.shedHintShown = false;
    this.shade = undefined;
    this.openedChannels = resetChannels();
    this.gateSnapshot = resetChannels();
    this.netarToken = {};
    this.netarDeaths = 0;
    this.levelStartedAt = this.time.now;

    // Scene listeners survive a restart, so replace them rather than stack them.
    this.events.off(Phaser.Scenes.Events.PAUSE, this.onScenePause);
    this.events.off(Phaser.Scenes.Events.RESUME, this.onSceneResume);
    this.events.on(Phaser.Scenes.Events.PAUSE, this.onScenePause);
    this.events.on(Phaser.Scenes.Events.RESUME, this.onSceneResume);
    gameState.startLevel(def.id);
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      tenders: this.physics.add.group({ allowGravity: false }),
      checkpoints: this.physics.add.group({ allowGravity: false }),
      generators: this.physics.add.group({ allowGravity: false }),
      gates: this.physics.add.staticGroup(),
      switches: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
    };

    this.level = new LevelManager(this, def);
    this.level.build();

    const spawn = this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    // Scene instances are reused. Without this reset a death in a level with
    // a checkpoint would respawn at the *previous* attempt's stall.
    this.respawn = { x: spawn.x, y: spawn.y };
    this.player = createPlayer(this, spawn.x, spawn.y);

    this.setupCamera();
    if (def.loadShedding) {
      this.shade = this.add
        .image(0, 0, TEX.loadShade)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(DEPTH.effects + 5)
        .setVisible(false);
    }
    this.setupCollisions();

    // HUD is a parallel scene so it never scrolls or fades with the camera.
    // The intro banner is a fresh-level-only visual; R/retry keeps the same
    // level id, so it is suppressed there and after a checkpoint respawn.
    const showIntro = lastStartedLevelId !== def.id;
    lastStartedLevelId = def.id;
    this.scene.launch(SCENES.HUD, { levelId: def.id, showIntro });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
    });

    this.bindKeys();
    this.scheduleNetar();

    this.events.once('shutdown', () => {
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
      // Restarting or quitting while paused must not leave the music ducked.
      audio.duck(false);
      // Leaving the level stops every voice line except a win still on Result.
      stopVoice('win');
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    // Live-tunable gravity.
    this.physics.world.gravity.y = TUNING.gravity;

    if (this.finished || this.dying) return;

    // Captured before the physics step, so the overlap handler can tell
    // whether the player was above an enemy on the previous frame.
    this.prevPlayerBottom = this.player.body.bottom;

    this.player.update(time, delta);
    this.carryRiders();
    this.updateLoadShedding(time, delta);

    if (this.player.y > this.level.heightPx + 120) this.killPlayer();
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(this.player, this.level.oneways);
    this.physics.add.collider(this.player, this.groups.platforms);
    this.physics.add.collider(this.player, this.groups.gates);

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.groups.gates);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.tenders, (_p, object) => {
      this.handleTender(object as Tender);
    });

    this.physics.add.overlap(this.player, this.groups.checkpoints, (_p, object) => {
      this.handleCheckpoint(object as Checkpoint);
    });

    this.physics.add.overlap(this.player, this.groups.generators, (_p, object) => {
      this.handleGenerator(object as Generator);
    });

    this.physics.add.overlap(this.player, this.groups.switches, (_p, object) => {
      this.handleSwitch(object as AddaSwitch);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer();
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      (object as Npc).talk(this.time.now);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', (event: KeyboardEvent) => {
      if (!event.repeat) this.pauseGame();
    });
    this.input.keyboard?.on('keydown-P', (event: KeyboardEvent) => {
      if (!event.repeat) this.pauseGame();
    });
    this.input.keyboard?.on('keydown-R', (event: KeyboardEvent) => {
      if (event.repeat || this.finished || this.dying) return;
      this.scene.restart({ levelId: this.levelDef.id });
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  /**
   * Ask for one dynamic Netar line after the level has loaded. The request is
   * fire-and-forget: it is never awaited in update(), and our own short deadline
   * means an offline or hanging endpoint cannot stall the game. Authored lines
   * are already on the NPC, so failure simply leaves them in place.
   */
  private scheduleNetar(): void {
    const npc = this.groups.npcs.getChildren()[0] as Npc | undefined;
    if (!npc) return;

    const token = this.netarToken;
    this.time.delayedCall(1_200, () => {
      if (this.netarToken !== token || !npc.active) return;

      const elapsed = Math.max(0, Math.floor((this.time.now - this.levelStartedAt) / 1000));

      // No `.env.local` means no request at all: no network error in the
      // console, and the authored lines are in place before the player arrives.
      if (!aiConfigured()) {
        if (this.netarToken === token && npc.active) {
          npc.setLines(fallbackNetarLines(this.netarDeaths, elapsed));
        }
        return;
      }

      const { system, prompt } = buildNetarPrompt({
        levelName: this.levelDef.name,
        deaths: this.netarDeaths,
        elapsedSeconds: elapsed,
      });

      const deadline = new Promise<string[] | null>((resolve) => {
        window.setTimeout(() => resolve(null), NETAR_UI_TIMEOUT_MS);
      });
      const reply = askLines(prompt, { system })
        .then((lines) => filterNetarLines(lines))
        .catch(() => []);

      void Promise.race([reply, deadline]).then((lines) => {
        if (this.netarToken !== token || !npc.active || this.finished || this.dying) return;
        npc.setLines(
          lines && lines.length > 0 ? lines : fallbackNetarLines(this.netarDeaths, elapsed),
        );
      });
    });
  }

  /* ------------------------------------------------------- interaction */

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    gameState.addCoin();
    audio.sfxCoin();
    this.burst(coin.x, coin.y, 0xffd166, 6);
  }

  private handleTender(tender: Tender): void {
    if (!tender.collect()) return;
    const isFirst = gameState.levelTenders === 0;
    gameState.addTender();
    audio.sfxTender();
    this.burst(tender.x, tender.y, 0xf4f8ff, 10);
    this.popup(tender.x, tender.y, 'TENDER +50', '#7ef2d0');

    // Teach the bonus on the first pickup (when there is more than one to go).
    if (isFirst && this.tenderTotal > 1) {
      bus.emit('toast', { text: 'Shob Tender nao: +1 life!' });
    }

    const bonus = gameState.claimTenderBonus(this.tenderTotal);
    if (bonus) {
      bus.emit('toast', {
        text:
          bonus === 'life'
            ? 'All Tenders collected! +1 life, +300'
            : 'All Tenders collected! +300 points',
      });
    }
  }

  private handleSwitch(switchboard: AddaSwitch): void {
    const gates = this.groups.gates.getChildren() as Gate[];
    const result = openChannel(this.openedChannels, gates, switchboard.channel);
    this.openedChannels = result.opened;
    if (result.newlyOpened.length === 0) return;

    for (const gate of gates) {
      if (gate.channel === switchboard.channel) gate.open();
    }
    switchboard.triggered = true;
    audio.sfxCheckpoint();
    bus.emit('toast', { text: 'HARTAL gate open — road clear!' });
  }

  private handleCheckpoint(checkpoint: Checkpoint): void {
    if (!checkpoint.activate()) return;
    // The stall's tile is the *standing* tile, the same convention as
    // `playerStart`, so its centre is a safe place to put the hero back.
    this.respawn = { x: checkpoint.x, y: checkpoint.y };
    // Gates opened up to here survive a death; later ones are rolled back.
    this.gateSnapshot = new Set(this.openedChannels);
    audio.sfxCheckpoint();
    bus.emit('toast', { text: 'Checkpoint! Tea break saved.' });
    this.popup(checkpoint.x, checkpoint.y - 24, 'CHECKPOINT', '#7ef2d0');
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive) return;
    const player = this.player;
    // A side hit knocks the player upward. Without this guard, the follow-up
    // overlap one frame later sits just above the enemy's top and is wrongly
    // scored as a stomp (playing "stomp"/"jam" instead of "hurt").
    if (player.isInvulnerable(this.time.now)) return;

    const stomping = isStomp({
      velocityY: player.body.velocity.y,
      previousBottom: this.prevPlayerBottom,
      bottom: player.body.bottom,
      enemyTop: enemy.body.top,
    });

    if (stomping) {
      enemy.kill();
      player.bounce(enemy.stompBounce);
      gameState.addScore(enemy.points);
      playSfx(this, enemy.texture.key === TEX.jam ? 'jam' : 'stomp');
      this.burst(enemy.x, enemy.y, 0x9a6cff, 8);
      this.cameras.main.shake(70, 0.0035);
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    playSfx(this, 'hurt');
    this.burst(player.x, player.y, 0xff6b6b, 5);
    if (!gameState.loseLife()) this.gameOver();
  }

  private handleSpring(spring: Spring): void {
    const player = this.player;
    // Only launch when not already travelling upward: avoids re-triggering.
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 6);
  }

  /* ---------------------------------------------------- load shedding */

  private updateLoadShedding(time: number, delta: number): void {
    const cfg = this.levelDef.loadShedding;
    if (!cfg || !this.shade) return;

    if (this.player.x < cfg.fromX * this.level.tileSize) {
      this.shade.setVisible(false);
      return;
    }
    if (!this.shedHintShown) {
      this.shedHintShown = true;
      bus.emit('toast', { text: 'Load shedding! Grab a generator to restore the lights.' });
    }

    const boosted = time < this.shedBoostUntil;
    // A paused scene does not run update(), so the cycle freezes by itself.
    if (!boosted) this.shedElapsed += Math.min(delta, 50);
    const phase = boosted ? 'on' : phaseAt(this.shedElapsed, cfg);
    if (phase === 'dark' && this.shedPhase !== 'dark') playSfx(this, 'blackout');
    this.shedPhase = phase;

    this.shade.setVisible(phase !== 'on');
    if (phase === 'on') return;

    const dark = phase === 'dark' ? 0.9 : 0.16 + 0.26 * Math.abs(Math.sin(time / 70));
    const cam = this.cameras.main;
    this.drawShade(dark, this.player.x - cam.scrollX, this.player.y - cam.scrollY - 8);
  }

  /** Paint darkness with a soft transparent hole around the player. */
  private drawShade(darkness: number, cx: number, cy: number): void {
    const texture = this.textures.get(TEX.loadShade) as Phaser.Textures.CanvasTexture;
    const ctx = texture.getContext();
    ctx.clearRect(0, 0, GAME.WIDTH, GAME.HEIGHT);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(4, 6, 14, ${darkness})`;
    ctx.fillRect(0, 0, GAME.WIDTH, GAME.HEIGHT);

    const radius = 190;
    const hole = ctx.createRadialGradient(cx, cy, 18, cx, cy, radius);
    hole.addColorStop(0, 'rgba(0,0,0,1)');
    hole.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = hole;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    texture.refresh();
  }

  private handleGenerator(generator: Generator): void {
    if (!generator.collect()) return;
    this.shedBoostUntil = this.time.now + 4500;
    audio.sfxTender();
    this.popup(generator.x, generator.y - 12, '+LIGHT', '#ffd166');
    bus.emit('toast', { text: 'Power restored for a few seconds!' });
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(): void {
    if (this.dying || this.finished) return;
    this.dying = true;
    // A reply from the previous life must not land after the respawn.
    this.netarDeaths += 1;
    this.netarToken = {};
    // A new attempt starts with a fresh power cycle and no generator boost.
    this.shedElapsed = 0;
    this.shedPhase = 'on';
    this.shedBoostUntil = 0;
    this.shedHintShown = false;
    this.shade?.setVisible(false);

    // Roll gates back to the last checkpoint; R rebuilds from scratch.
    this.openedChannels = new Set(this.gateSnapshot);
    for (const gate of this.groups.gates.getChildren() as Gate[]) {
      if (this.openedChannels.has(gate.channel)) gate.open();
      else gate.close();
    }
    for (const switchboard of this.groups.switches.getChildren() as AddaSwitch[]) {
      if (!this.openedChannels.has(switchboard.channel)) switchboard.triggered = false;
    }

    this.player.kill();
    // Death is still a hurt: "blackout" is reserved for load-shedding later.
    playSfx(this, 'hurt');
    const alive = gameState.loseLife();
    this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (!alive) {
        this.gameOver();
        return;
      }
      // Respawn in place: the world is *not* rebuilt, so everything already
      // collected (coins, Tenders, score) stays collected. Only the hero is
      // moved back — R / Retry / the next level rebuild from the start.
      this.player.revive(this.respawn.x, this.respawn.y);
      this.dying = false;
      this.prevPlayerBottom = this.player.body.bottom;
      input.clearTransient();
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;
    if (gameState.lives <= 0) return;
    this.finished = true;
    this.netarToken = {};

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;
    playSfx(this, 'win');

    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.score,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
    });

    this.burst(this.player.x, this.player.y - 24, 0x7ef2d0, 18);
    this.cameras.main.flash(180, 255, 255, 255);

    this.time.delayedCall(550, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  private pauseGame(): void {
    if (this.finished || this.dying) return;
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------------- platform ride */

  /**
   * Carry whoever stands on a moving platform by its per-frame motion.
   *
   * We cannot use `platform.body.deltaX()` here: Arcade resets its delta after
   * the physics step, so by the time the scene's `update` runs it is always 0.
   * Instead we remember where each platform was last frame and move the rider
   * by the difference.
   */
  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (!body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }

  /** Short floating label, used by pickups that deserve a word. */
  private popup(x: number, y: number, text: string, color: string): void {
    const label = this.add
      .text(x, y - 12, text, {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        color,
        stroke: '#0b1220',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.effects);

    this.tweens.add({
      targets: label,
      y: y - 46,
      alpha: 0,
      duration: 750,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }
}
