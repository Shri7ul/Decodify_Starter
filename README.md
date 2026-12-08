# Decodify: Dhaka Dash

**Live demo:** https://triodes-game.vercel.app/

Decodify: Dhaka Dash is a satirical 2D platformer set in a fictional Dhaka, where a commuting hero dodges traffic, haggling crowds and ferry queues across three short levels. Its signature mechanic is **load-shedding**: the lights cycle through on, warning and dark phases, shrinking your view until you find a generator. Coins, Tenders, stompable enemies, moving platforms, tea-stall checkpoints, Hartal gates and chatty NPCs fill out the run. The game is built with Phaser 3 + TypeScript and remains a data-driven starter: levels are JSON, and every feature is a small module you can extend.

## How to run

```bash
npm install
npm run dev
npm run check
```

On Windows PowerShell, use `npm.cmd` instead of `npm` if the script execution policy blocks it (for example `npm.cmd run check`). Open the printed URL and press Enter to start. `npm run check` runs the Decodify identity check, secret scan, level validation, typecheck, unit tests and production build.

## Prerequisites and quickstart

Install **Node 22.12+ LTS** before the hackathon starts (`node -v` to verify).

```bash
npm install
npm run dev
```

On Windows PowerShell, if `npm` fails with a script execution policy error, run `npm.cmd` (or use Command Prompt or Git Bash). Open the printed URL, press Enter twice, and play.

## Keep the name

The game must remain named **Decodify** across the title screen, browser tab (`index.html`), this README heading, and `package.json`. Change the levels, hero, story, mechanics, art, and audio, but keep the name so judging compares every team against the same baseline.

## Controls

| Action | Keys |
| :--- | :--- |
| Move | `A` / `D` or Left / Right |
| Jump | `Space`, `W`, `Z`, or Up |
| Pause | `Esc` or `P` |
| Restart level | `R` |
| Sound on/off | `M` |
| Unlock all levels (Level Select) | `U` |
| Tuning panel | `~` (backtick) |
| Erase saved progress | `R` twice on the title screen (hold is ignored) |
| Start / advance | `Enter` or `Space` |

On the Level Select screen, **`U` unlocks all levels** so you can jump straight to any stage. Touch devices get on-screen controls automatically. Sound is on by default: a
code-made WebAudio soundtrack plus jump, coin and Tender effects, and six voice
lines loaded from `public/audio/`. Press `M` in any scene to silence everything;
the choice is remembered between sessions. Voice lines generated with
ElevenLabs (elevenlabs.io).

## Levels

- **1-1 Mirpur Road** — a traffic-jammed teaching level: small gaps, coins, a safe middle with a tea-stall checkpoint, and a oneway overbridge before the office-bus-stop goal.
- **1-2 Bazaar Run** — awning rooftops hide Tenders, Dam-er Bolts hop with a visible squash, and the second half goes dark with load-shedding and generators.
- **1-3 Launch Ghat** — ride moving ferries over the water, tap Chaer Adda switches to open Hartal gates, and cross a final blackout stretch to the launch terminal.

## Custom mechanics and entities

- **Load-shedding** cycles through `on`, `warning` and `dark` phases inside designated zones. Darkness dims the world with a soft light around the player while the HUD and nearby enemies stay readable; a **generator** pickup restores light for a few seconds. Zones contain no pits or spikes.
- **Jam** is a stompable traffic enemy; **CNG** is a charging enemy; **Dam-er Bolt** hops in a steady rhythm with a squash telegraph and never walks off a ledge.
- **Tender** pickups are optional risk/reward collectibles. Collect **all** Tenders in a level to get **+1 life (up to the maximum) and +300 points** once per attempt.
- **Tea-stall checkpoints** save your respawn spot. Coins, Tenders and score already collected stay collected; lives are not restored. Gates opened before the checkpoint stay open after a death; `R` resets everything.
- **Hartal gates** and **Chaer Adda switches** are linked by a `channel` string. Touching a switch opens every gate on that channel with a fade-out and a disabled body; gates with no matching switch fail level validation.
- **Moving platforms** carry the player along their path without sliding off.
- **NPCs** deliver short Banglish dialogue lines with an authored fallback, so conversations never stall.

## AI usage disclosure

This project was built with the help of Claude (Anthropic) as the AI coding assistant.

## Audio credits

Voice lines generated with ElevenLabs (elevenlabs.io). The pre-generated mp3 files live in `public/audio/` (`jump`, `stomp`, `hurt`, `blackout`, `jam`, `win`); there are no runtime ElevenLabs calls. Sound effects and music are synthesized with WebAudio. The game runs without the mp3 files. Gameplay art is procedural canvas textures generated in `src/core/textures.ts`; `public/assets/` only holds small, unused demo PNG examples from the starter.

<!-- AI-NETAR -->
The Netar NPC uses 15 authored fallback lines by default, with no network
request when no endpoint is configured. When an OpenAI-compatible endpoint is
set in `.env.local`, it asks for one short fictional line with a 5 second
deadline, filters the reply, and ignores any result arriving after a restart,
level change or death; errors, timeouts and filtered replies fall back to the
authored lines. No API key is stored in the repo. The generated path was
verified with a local mock endpoint; no hosted AI service was used.

## Hackathon rules and judging

- **Time and cutoff:** 5 hours. The top 50 teams qualify for the Onsite Final.
- **AI coding assistants:** Cursor, Copilot, Claude, Codex, and similar tools are allowed. Test and understand every change you submit.
- **Originality rule:** Copying tutorial examples from [docs/CHALLENGES.md](docs/CHALLENGES.md) (`Bouncer`, `Gem`, `npc.keeper`) unchanged only meets the minimum `R3`/`R4` baseline. High Creativity scores require original mechanics, enemies, level design, or visual identity.
- **Deliverables:** Your GitHub repository (or project folder), a **2 to 5 minute demo or explanatory video** showing your changes and gameplay, and a short change summary in your README (plus offline AI proof if you implement the AI track; a live URL is optional).

### Scoring rubric (100% Base + Up to 15% Bonus)

| Criterion | Weight | What judges look for |
| :--- | :---: | :--- |
| Gameplay and Fun | 30% | Playable, readable, fair progression, enjoyable for a first-time player |
| Technical Execution | 25% | Clean data-driven code, zero console errors, passes `npm run check` |
| Creativity and Identity | 25% | Original mechanics, enemies, level ideas, art, or theme |
| Craft and Polish | 20% | Controls, visual readability, juice, feedback, audio |
| AI Integration (Optional Bonus) | Up to +15% | Runtime AI feature (dialogue, levels, cast) with graceful offline fallback |

A strong non-AI game competes at full 100% weight. If you add AI, the game must still boot and finish with the AI gateway switched off.

## What is in the box

- **1-1 "Mirpur Road"**, **1-2 "Bazaar Run"** and **1-3 "Launch Ghat"**, plus `_template.json` for new levels.
- **Procedural canvas art** in `src/core/textures.ts`, plus ready-to-load PNG examples in `public/assets/`.
- **Code-made audio** in `src/systems/Audio.ts` (music, coin, jump, Tender, stomp, win) with optional voice lines in `public/audio/` and a persisted `M` mute key.
- **Live tuning panel** (`~`) to adjust gravity, jump height, and acceleration during play.
- **Level validator** (`npm run validate`) checking ragged maps, unknown legend characters, spawns inside walls, and missing goals.
- **Unit and E2E tests** via Vitest and Playwright (`tests/`).
- **Optional AI seam** in `src/ai/client.ts` (`ask`, `askJson`, `askLines`, `25 s` timeout) wired through Vite's `/llm` dev proxy for FreeLLMAPI or any OpenAI-compatible `/v1` endpoint. Read [docs/AI.md](docs/AI.md) before using it.

## Project map

```text
src/
  main.ts                 Phaser config + scene list
  types.ts                shared, Phaser-free data types
  ai/client.ts            optional OpenAI-compatible client (unused by default)
  config/                 game size, depth, physics tuning, themes
  core/                   event bus, entity registry, procedural art, animations
  content/                hero spec + custom entity registrations
  data/legend.ts          map character -> tile kind rules
  entities/               Player, Coin, Tender, Checkpoint, Generator, Gate, AddaSwitch, Goal, MovingPlatform, Npc, Spring, Spikes, enemies/ (Walker, Jam, Cng, DamBolt)
  levels/                 worlds.ts + world1/*.json
  scenes/                 Boot, Title, LevelSelect, Game, HUD, Pause, Result
  systems/                input, save, run state, level builder, audio, voice, sfx
  ui/                     Button, TuningPanel, TouchControls
  utils/                  math, level validation
public/
  assets/                 custom character PNGs
  audio/                  optional sound files (Challenge 11)
scripts/
  validate-levels.ts      level JSON validator
  verify-submission.ts    one-command pre-submission check (npm run check)
docs/                     CHALLENGES.md, CHARACTERS.md, AI.md, EXTENDING.md, LEVEL_FORMAT.md, TUNING.md, ASSETS.md, Decodify_Problem_Statement.pdf
```

## Common tasks

| I want to... | Do this |
| :--- | :--- |
| Draw a character | Put art in `public/assets/`, load in `PreloadScene`, point a texture key at it |
| Change the hero's look | Draw a 256x32 sheet and point `PLAYER_SPEC.texture` at it |
| Change how the hero moves | Subclass `Player` and return it from `createPlayer` |
| Add an NPC | Add `"type": "npc.keeper"` in level JSON, or register a type in `src/content/index.ts` |
| Add an enemy | Copy `Walker`, change `tick()`, register in `src/content/index.ts` |
| Add a level | Copy `_template.json`, import and add it in `src/levels/worlds.ts` |
| Change physics feel | Press `~` and tune live, then copy values into `src/config/physics.ts` |
| Add sound | Follow [CHALLENGES.md](docs/CHALLENGES.md#challenge-11--give-it-a-voice) |
| Add runtime AI (Bonus) | Follow [docs/AI.md](docs/AI.md) |

## Scripts and submission check

Run `npm run check` before submitting. It verifies that the `Decodify` name is intact, checks `src/` for hardcoded API keys, and runs `validate`, `typecheck`, `test`, and `build`.

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start Vite dev server with hot reload |
| `npm run check` | Run Decodify identity check, secret scan, `validate`, `typecheck`, `test`, and `build` |
| `npm run build` | Type-check and build static files into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright smoke test (`npx playwright install chromium` once) |
| `npm run validate` | Validate every level JSON |
| `npm run format` | Run Prettier across the project |

## Deploying (optional)

`vite.config.ts` sets `base: './'`, so `dist/` works on Vercel, Netlify, or GitHub Pages. Never commit `.env.local` or put real provider keys in `VITE_` variables.

## Note for organizers and judges

Read [docs/Decodify_Problem_Statement.pdf](docs/Decodify_Problem_Statement.pdf) and [docs/CHALLENGES.md](docs/CHALLENGES.md) before kickoff. On Level Select, press **`U`** to unlock every level in a team's build immediately so you can reach custom levels in seconds.
