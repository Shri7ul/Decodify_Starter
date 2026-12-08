import type Phaser from 'phaser';
import { audio } from '@/systems/Audio';
import { playVoice } from '@/systems/voice';

/** Every action that has a recorded voice line. `blackout` is reserved. */
export type SfxKey = 'jump' | 'stomp' | 'hurt' | 'jam' | 'win' | 'blackout';

/** The jump voice line is a treat, not a metronome. */
const JUMP_VOICE_GAP_MS = 8000;
let lastJumpVoice = -Infinity;

/**
 * Play one action's sound.
 *
 * The mp3 is optional: `playVoice()` returns false when the file is missing or
 * could not be decoded, and we answer with a code-made synth hit instead. The
 * game therefore never throws because of a bad asset, and never goes silent
 * just because `public/audio/` was deleted.
 */
export function playSfx(scene: Phaser.Scene, key: SfxKey): void {
  // Jump always keeps its short synth chirp; the voice line is rationed so it
  // stays a reaction to a real jump rather than a loop.
  if (key === 'jump') {
    audio.sfxJump();
    const now = scene.time.now;
    if (now - lastJumpVoice >= JUMP_VOICE_GAP_MS) {
      lastJumpVoice = now;
      playVoice(scene, 'jump');
    }
    return;
  }

  if (playVoice(scene, key)) return;

  switch (key) {
    case 'stomp':
    case 'jam':
      audio.sfxStomp();
      break;
    case 'hurt':
      audio.sfxHurt();
      break;
    case 'win':
      audio.sfxWin();
      break;
    case 'blackout':
      audio.sfxBlackout();
      break;
  }
}
