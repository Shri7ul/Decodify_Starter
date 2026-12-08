import { bus } from '@/core/EventBus';

/**
 * Run state that must survive a scene restart: lives, coins, score.
 *
 * Kept as a module singleton on purpose — restarting the GameScene (death,
 * retry) should not wipe the run.
 */
class GameState {
  /** Hearts the HUD draws, and the ceiling a bonus may never exceed. */
  readonly maxLives = 3;
  lives = 3;
  /** Coins collected across the whole run (shown in the HUD). */
  coins = 0;
  score = 0;
  /** Coins collected in the current level (saved as the level best). */
  levelCoins = 0;
  /** Tenders collected in the current level. Resets on every level (re)start. */
  levelTenders = 0;
  /** True once this attempt has paid the all-Tenders bonus. */
  private tenderBonusGiven = false;
  currentLevelId = '';

  startRun(levelId: string): void {
    this.lives = this.maxLives;
    this.coins = 0;
    this.score = 0;
    this.startLevel(levelId);
  }

  /** Entering a new level keeps lives/score, resets per-level counters. */
  startLevel(levelId: string): void {
    this.currentLevelId = levelId;
    this.levelCoins = 0;
    this.levelTenders = 0;
    this.tenderBonusGiven = false;
  }

  addCoin(): void {
    this.coins += 1;
    this.levelCoins += 1;
    this.addScore(10);
    bus.emit('coins:changed', { coins: this.coins });
  }

  addScore(points: number): void {
    this.score += points;
    bus.emit('score:changed', { score: this.score });
  }

  /** A Tender is worth more than a coin and is counted per level. */
  addTender(points = 50): void {
    this.levelTenders += 1;
    this.addScore(points);
    bus.emit('tenders:changed', { tenders: this.levelTenders });
  }

  /**
   * The all-Tenders reward: one extra heart (never above `maxLives`) and 300
   * points, paid once per attempt. Returns `'life'` when a heart came back,
   * `'points'` when the player was already at full health, and `null` when
   * the bonus does not apply (already claimed, or not every Tender yet).
   */
  claimTenderBonus(total: number): 'life' | 'points' | null {
    if (this.tenderBonusGiven || total <= 0 || this.levelTenders < total) return null;
    this.tenderBonusGiven = true;
    this.addScore(300);

    if (this.lives < this.maxLives) {
      this.lives += 1;
      bus.emit('lives:changed', { lives: this.lives });
      return 'life';
    }
    return 'points';
  }

  /** Returns true when the player still has lives left. */
  loseLife(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    bus.emit('lives:changed', { lives: this.lives });
    return this.lives > 0;
  }

  reset(): void {
    this.lives = this.maxLives;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.levelTenders = 0;
    this.tenderBonusGiven = false;
    this.currentLevelId = '';
  }
}

export const gameState = new GameState();
