# Decodify

Dhaka Dash

A satirical fictional Dhaka platformer where load-shedding is the signature mechanic.

**Live demo:** https://triodes-game.vercel.app/

## Theme: Dhaka Dash

A fictional, generic, satirical Dhaka: traffic jams, CNGs, bazaar price hikes,
load-shedding, hartal, tea-stall adda and the launch ghat. No real people,
parties, brands or events appear in the game.

## Levels

| Level | Theme | Size | What is new |
| :--- | :--- | :--- | :--- |
| 1-1 Mirpur Road | `jam` | 300x18 tiles | Traffic-themed teaching level: small gaps, a oneway overbridge, two tea-stall checkpoints, an office-bus-stop goal. Always lit. |
| 1-2 Bazaar Run | `bazaar` | 280x18 tiles | Awning oneways hide Tenders; hopping Dam-er Bolts; load-shedding and generators in the second half. |
| 1-3 Launch Ghat | `river` | 300x18 tiles | Moving ferry platforms, two Hartal gate and Chaer Adda switch puzzles, a checkpoint, generators and a final load-shedding stretch. |

## Custom mechanics and entities

- **Load-shedding** runs through `on`, `warning` and `dark` phases in configured
  zones. Darkness narrows vision to a soft light circle around the player while
  the HUD and nearby enemies stay readable; a **generator** pickup restores
  light for a few seconds. Dark zones contain no pits or spikes.
- **Jam** is a stompable traffic enemy; **CNG** is a charger; **Dam-er Bolt**
  hops in a steady rhythm with a visible squash and does not hop off ledges.
- **Tender** pickups are optional risk/reward collectibles. Collecting every
  Tender in a level grants **+1 life, capped at the maximum, and +300 points**
  once per attempt.
- **Tea-stall checkpoints** record the respawn point. Coins, Tenders and score
  stay collected after a lost life; lives are not restored. A gate opened
  before the checkpoint stays open after death; `R` resets everything.
- **Hartal gates** and **Chaer Adda switches** share a `channel` string.
  Touching a switch opens every gate on that channel (fade-out, body disabled);
  a gate with no matching switch fails level validation.
- **Moving platforms** carry the player without sliding off.
- **NPCs** deliver short Banglish lines with authored fallback dialogue.

## AI Netar (AI bonus track)

<!-- AI-NETAR -->
The Netar NPC asks an OpenAI-compatible endpoint for one short fictional line
via `askLines` and `Npc.setLines()`, using the level name, deaths so far and
elapsed seconds as context. It never blocks the game loop: a 5 second UI
deadline applies, stale results are ignored after `R`, level change or death,
and 15 authored fallback lines cover no key, no server, timeout, error, empty
or filtered replies. Output is capped and filtered against banned names, URLs
and digits-only lines; the prompt forbids real people, parties, brands and
events. The generated path was tested with a local OpenAI-compatible mock
endpoint; no hosted AI service was used. Configure `VITE_AI_BASE_URL` and
`VITE_AI_MODEL` in `.env.local`; leave `VITE_AI_API_KEY` empty. No API key is
stored in the repo.
<!-- AI-NETAR -->

## Controls

| Action | Keys |
| :--- | :--- |
| Move | `A` / `D` or Left / Right |
| Jump | `Space`, `W`, `Z`, or Up |
| Pause / resume | `Esc` or `P` |
| Restart level | `R` |
| Sound on/off | `M` |
| Tuning panel | `~` (backtick) |
| Start / advance | `Enter` or `Space` |
| Erase saved progress | `R` twice on the title screen (hold is ignored) |
| Unlock all levels (Level Select) | `U` |

**Judge shortcut:** press `U` on Level Select to unlock all three levels.
Touch devices get on-screen controls automatically. Mute is persisted between
sessions.

## Audio and asset credits

- Voice lines generated with **ElevenLabs (elevenlabs.io)**. Pre-generated mp3
  files live in `public/audio/` (`jump`, `stomp`, `hurt`, `blackout`, `jam`,
  `win`). There are no runtime ElevenLabs calls, and the game runs without
  the mp3 files.
- Music and sound effects are synthesized with WebAudio in `src/systems/`.
- All gameplay sprites are procedural canvas textures from the Decodify starter
  (`src/core/textures.ts`). `public/assets/` contains only unused demo PNG
  examples from the same starter. No other third-party asset sources are used.

## Built with AI

Built with the help of Claude (Anthropic) as the AI coding assistant.

## Quality gate

`npm run check` verifies the Decodify name, scans `src/` for API keys, validates
all level JSON, type-checks, runs the unit tests and builds. Current output:
**58 tests passed, 0 failures, exit 0**.

```bash
npm install
npm run dev
npm run check
```

On Windows PowerShell, use `npm.cmd` if `npm` is blocked by the execution
policy, for example `npm.cmd run check`. Open the printed URL and press Enter.

## Repo notes

The name **Decodify** stays unchanged on the title screen, in `index.html`, in
`package.json` and in this README heading. No API keys are in `src/`, and
`.env.local` is never committed. `DEVELOPMENT_REPORT*.md`, `.docs/`, `dist/`
and `node_modules/` are ignored. See
[docs/Decodify_Problem_Statement.pdf](docs/Decodify_Problem_Statement.pdf) and
[docs/CHALLENGES.md](docs/CHALLENGES.md) for the original starter rules.
