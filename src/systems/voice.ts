import type Phaser from 'phaser';
import { audio } from '@/systems/Audio';

/** Shortest gap between two plays of the same line, ms. */
const COOLDOWN: Record<string, number> = {
  jump: 260,
  stomp: 90,
  hurt: 400,
  jam: 120,
  blackout: 600,
  win: 900,
};

/** One reusable sound per line, so a long run never leaks sound objects. */
const players = new Map<string, Phaser.Sound.BaseSound>();
let current: Phaser.Sound.BaseSound | null = null;
const lastPlayed: Record<string, number> = {};

audio.subscribe((muted) => {
  if (muted) current?.stop();
});

/**
 * Play one voice line. Only one is ever audible: the previous line is stopped
 * first. Returns false when the file is missing or broken, so the caller can
 * fall back to a synth blip instead of going silent.
 */
export function playVoice(scene: Phaser.Scene, key: string): boolean {
  if (audio.isMuted) return true;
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
    lastPlayed[key] = now;
    return true;
  } catch {
    return false;
  }
}
