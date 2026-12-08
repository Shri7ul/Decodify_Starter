import type Phaser from 'phaser';
import { audio } from '@/systems/Audio';
import { playVoice } from '@/systems/voice';

/** Every action that has a recorded voice line. */
export type SfxKey = 'jump' | 'stomp' | 'hurt' | 'blackout' | 'jam' | 'win';

/**
 * Play one action's sound.
 *
 * The mp3 is optional: `playVoice()` returns false when the file is missing or
 * could not be decoded, and we answer with a code-made synth hit instead. The
 * game therefore never throws because of a bad asset, and never goes silent
 * just because `public/audio/` was deleted.
 */
export function playSfx(scene: Phaser.Scene, key: SfxKey): void {
  // Jump always keeps its short synth chirp; the voice line layers on top.
  if (key === 'jump') audio.sfxJump();

  if (playVoice(scene, key)) return;

  switch (key) {
    case 'stomp':
    case 'jam':
      audio.sfxStomp();
      break;
    case 'hurt':
    case 'blackout':
      audio.sfxHurt();
      break;
    case 'win':
      audio.sfxWin();
      break;
    case 'jump':
      // Already played above.
      break;
  }
}
