import type Phaser from 'phaser';
import { audio } from '@/systems/Audio';

/** Shortest gap between two plays of the same line, ms. */
const COOLDOWN: Record<string, number> = {
  jump: 260,
  stomp: 90,
  hurt: 400,
  jam: 120,
  win: 900,
  blackout: 1500,
};

/** One reusable sound per line, so a long run never leaks sound objects. */
const players = new Map<string, Phaser.Sound.BaseSound>();
let current: Phaser.Sound.BaseSound | null = null;
const lastPlayed: Record<string, number> = {};

/** Once the win line starts, nothing may interrupt it. */
let winLock = false;

audio.subscribe((muted) => {
  if (muted && current) {
    current.stop();
    current = null;
    winLock = false;
  }
});

/**
 * Play one voice line. Only one is ever audible: the previous line is stopped
 * first. Returns false when the file is missing or broken, so the caller can
 * fall back to a synth blip instead of going silent.
 */
export function playVoice(scene: Phaser.Scene, key: string): boolean {
  // Dev-only trace: which line was actually requested (and therefore played).
  if (import.meta.env.DEV) console.debug('[voice]', key);
  if (audio.isMuted) return true;
  if (winLock) return true;
  if (!scene.cache.audio.exists(key)) return false;

  const now = scene.time.now;
  const gap = COOLDOWN[key] ?? 120;
  if (now - (lastPlayed[key] ?? -1e9) < gap) return true;

  try {
    let sound = players.get(key);
    if (!sound) {
      sound = scene.sound.add(key);
      players.set(key, sound);
    }

    if (current && current !== sound) current.stop();
    sound.stop();
    sound.play();
    current = sound;
    if (key === 'win') winLock = true;
    lastPlayed[key] = now;
    return true;
  } catch {
    return false;
  }
}

/**
 * Stop whatever is speaking, e.g. when a level is left. Pass `'win'` to let the
 * level-complete line finish on the result screen.
 */
export function stopVoice(keep?: string): void {
  if (current && current.key !== keep) {
    current.stop();
    current = null;
  }
  if (keep !== 'win') winLock = false;
}
