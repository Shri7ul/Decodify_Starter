# Voice lines

Six short voice lines, loaded automatically by `PreloadScene`:

| Key        | File           | When                                             |
| ---------- | -------------- | ------------------------------------------------ |
| `jump`     | `jump.mp3`     | player jumps (voice at most once every 8 s)      |
| `stomp`    | `stomp.mp3`    | walker or CNG stomped                            |
| `hurt`     | `hurt.mp3`     | player loses a heart, or dies                    |
| `blackout` | `blackout.mp3` | reserved for load-shedding — not wired yet       |
| `jam`      | `jam.mp3`      | Jam stomped (replaces the stomp line)            |
| `win`      | `win.mp3`      | level complete (never interrupted by other lines) |

The background music and the coin / jump / Tender / stomp / win effects are
generated with WebAudio in `src/systems/Audio.ts` — they need no files.

## Safe to delete

A missing or broken mp3 never crashes the game and never blocks boot:

- `PreloadScene` logs a `loaderror` warning and continues.
- `playVoice()` checks the audio cache before playing and returns `false` when
  the file is absent, so `playSfx()` falls back to the synth effect.

Only one voice line plays at a time, and each has a short cooldown so rapid
actions do not stack.

## Mute

`M` toggles all sound (music, effects and voice) in every scene. The setting is
stored in `localStorage` under `decodify.audio.v1` and survives a reload. A small
`M: sound on/off` badge sits at the bottom of the screen.

## Credits

Voice lines generated with ElevenLabs (elevenlabs.io). Keep files small and only
ship audio you are allowed to use; record the source in `docs/ASSETS.md` or a
`CREDITS.md`.
