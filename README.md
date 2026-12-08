# Decodify — Cassette-Cat & Toybox Symphony Edition

**Decodify** is a joyful, musical 2D Phaser 3 + TypeScript platformer built for the **Decode December: Online Preliminary Hackathon**. Play as **Pip the Cassette-Cat** across a vibrant 6-track sticker-pop campaign where every action plays like a musical toy instrument — featuring **Cassette Side-A / Side-B Flipping (`♪` / `♫`)**, **360° Somersault Boogie-Dash**, **Encore Star-Bubbles**, **Pentatonic Marimba Coin Combos**, **Rewind Pip (`◄◄ REWIND`) Ghost Chases**, **`D-E-C-O-D-E` Sticker Letters**, **Confetti Celebrations**, and two runtime AI systems (**DJ Boombox Oracle** + **AI Mixtape Stage Forge**) with seamless offline fallbacks.

---

## Quick Start

Requires **Node.js 22.12+ LTS** (`node -v`).

```bash
npm install
npm run dev
```

*(On Windows PowerShell, use `npm.cmd install`, `npm.cmd run dev`, and `npm.cmd run check` if script execution policy blocks `npm`.)*

Open the Vite URL, press **Enter** twice to launch `1-1`, or press **`U`** on Level Select to immediately unlock all 6 stages (Judge Shortcut).

---

## Added Levels (World 1 + World 2: Signal Sector)

| ID | Stage Name | Theme | Highlights |
| :---: | :--- | :---: | :--- |
| `1-1` | First Steps | `meadow` | Starter stage (preserved & playable end-to-end) |
| `1-2` | The Toolkit | `dusk` | Starter stage with springs, moving platform & reactive NPC |
| `2-1` | **Frequency Lab** | `cyber` | Introduces **Phase-Decode Shift** (`C`/`A` Cyan & Amber tiles), Checkpoint, secret Data Shards, Sentinel Drone |
| `2-2` | **Relay Spire** | `aurora` | Introduces **Signal Dash** + **Relay Nodes** aerial chains, vertical spire climb, Sentinel Drone stomps |
| `2-3` | **Firewall Vault** | `vault` | Combines **Phase-Locked Pulse Lasers**, Moving Platforms, **`K-E-Y` Cipher Letters**, and a sealed **Firewall Gate** |
| `2-4` | **Core Decryption** | `vault` | Climactic finale: outrun your **Echo Glitch** clone and spell **`D-E-C-O-D-E`** across 6 Cipher Letters to shatter the Core Gate |
| `ai-*` | **AI Cipher Forge** | `cyber`/`aurora`/`vault` | Runtime-generated bonus stages via `G` on Level Select (live `/v1` LLM or seeded algorithmic fallback) |

---

## Original Mechanics & Custom Entities

All mechanics and entities are original builds (not copied from `docs/CHALLENGES.md`):

- **Phase-Decode Shift (`SHIFT` or `E`):** Flips the world between **CYAN (`phaseA`)** and **AMBER (`phaseB`)** frequencies. Inactive phase tiles display as dashed holographic wireframes so jumps are readable before toggling, with an anti-crush safety lift and distinct harmonic synth chords.
- **Signal Dash (`X` / `K` / `J`) & Signal Relay Nodes (`relay.node`):** Directional air-dash with glowing afterimages and micro-hitstop. Recharges on landing, touching floating Relay crystals, or stomping enemies. Dashing through enemies defeats them!
- **Telegraphed Pulse Lasers (`hazard.laser`):** Cycle `IDLE → TELEGRAPH → ACTIVE` and optionally lock to `cyan` or `amber` phase so players can phase-shift safely through them.
- **Echo Glitch (`enemy.echo`):** A corrupted neon-magenta clone that records your exact trajectory via `EchoTrailBuffer` and replays your movements 2.7 seconds behind you in the finale — standing still or backtracking lets your past catch up! (Pauseable in Assist Mode.)
- **Cipher Letters (`D-E-C-O-D-E` / `K-E-Y`) & Locked Firewall Gates (`cipher.key`, `cipher.gate`):** Glowing holographic letter fragments that light up live HUD slots (`[ D E C O D E ]`) and persist across Checkpoint syncs before shattering the wall-sealed Vault Gate.
- **Cursor-Reactive Floating Tiles & Click-to-Conjure Melody Pads:** Sweeping your mouse cursor across menus or gameplay stages levitates nearby tiles upward in a magnetic musical ripple! In gameplay, hovering empty air previews a twinkling pixel Holo-Tile and **Left-Clicking** conjures a temporary 4-second **Floating Melody Cushion** (`cursorTile.ts`) you can jump onto.
- **Authentic Offline Pixel Typography:** Bundled open-licensed **`Silkscreen`** pixel font (`public/fonts/`, SIL OFL 1.1) paired with custom pixel-art HUD hearts and nearest-neighbor rendering so every menu, speech bubble, popup, and medal renders razor-sharp 100% offline.
- **Sticker-Pop Cassette Carnival Visuals & Toybox Symphony Audio:** Custom **Pip the Cassette-Cat** hero (cat-ear headphones, rosy cheeks, ribbon tail, 360° mid-air somersault flips), musical **`♪` Side-A / `♫` Side-B** sticker blocks, **DJ Boombox** NPCs, **Fuzz-Bop** & **Vinyl-Bee** critters, **Gold Vinyl** bonus discs, carnival pennant & spinning vinyl-sun parallax backgrounds, **pentatonic marimba coin melody combos**, floating musical popups, and stage-clear **confetti cannons**!
- **Checkpoints (`checkpoint`):** Mid-level sync beacons that lock in your respawn point *and* collected Cipher Letters across deaths (cleared by full restart `R`).
- **Sentinel Drones (`enemy.drone`):** Hovering sine-wave patrol enemies worth `200 pts` that recharge Signal Dash on stomp.
- **Data Shards (`shard`):** High-value `50 pts` collectibles hidden on upper skill paths.
- **Speedrun Timer, Rank Medals (`S`/`A`/`B`/`C`) & Assist Mode:** Live timer in HUD, persisted best time & rank medal in `SaveManager`, plus Pause menu toggles for **80% Slow-Mo**, **Infinite Dash**, and **Audio Mute (`M`)**.

---

## Controls

| Action | Keys |
| :--- | :--- |
| Move | `A` / `D` or `←` / `→` |
| Jump | `Space`, `W`, `Z`, or `↑` |
| **Phase-Decode Shift (Side A ↔ Side B)** | `Shift` or `E` |
| **Signal / Boogie Dash** | `X`, `K`, or `J` |
| **Cursor Floating Tiles & Conjure Melody Pad** | Move Mouse Cursor to float tiles · `Left-Click` empty air to spawn a 4s Floating Pad |
| **AI Glitch Oracle Adaptive Hint** | `H` |
| **Toggle Procedural Synth Audio** | `M` |
| **AI Cipher Forge (on Level Select)** | `G` (`Tab` cycles preset: Phase / Dash / Vault) |
| Pause / Assist Mode | `Esc` or `P` (`Q` to quit from Pause) |
| Restart level (clears checkpoint) | `R` (press twice on Title to erase save) |
| **Judge Shortcut: Unlock All Levels** | `U` (on Level Select) |
| Live Physics Tuning Panel | `` ~ `` / `` ` `` |

---

## Optional AI Track (+15% Bonus) & Offline Fallback Proof

Built on `src/ai/client.ts` (OpenAI-compatible `/v1` endpoint via Vite `/llm/v1` proxy; **zero hardcoded keys**):

1. **AI Glitch Oracle (`src/ai/oracle.ts` + `src/ai/telemetry.ts`):**
   - Tracks real-time run telemetry (death causes: `laser`, `fall`, `spike`, `enemy`; phase flips; dashes; coins; elapsed time).
   - **Dynamic NPC Dialogue:** Rewrites NPC lines asynchronously via `askLines()` on level entry (guarded by `npc.active`).
   - **On-Demand Adaptive Hints (`H`):** Calls `askJson()` for a schema-validated `{ tactic, hint }` coaching tip without blocking gameplay.
   - **Offline Behavior:** When the AI server is offline or times out, switches cleanly to deterministic telemetry-aware hints and reactive NPC dialogue — displaying `AI: FALLBACK [H]` in the HUD so offline fallback is visibly proven with zero lag or crashes.

2. **AI Cipher Forge (`src/ai/cipherForge.ts`):**
   - Accessible directly from Level Select via **`G`** (or the **FORGE [G]** button) with 3 selectable presets (`PHASE LAB`, `DASH GAUNTLET`, `FIREWALL VAULT`).
   - Requests a `LevelDef` JSON via `askJson()`, runs a deterministic sanitizer/auto-repairer (`sanitizeGeneratedLevel`), validates with `validateLevel()` (retrying once with validator errors if needed), registers via `registerLevel()`, and launches immediately.
   - **Offline Behavior:** When offline, seamlessly generates a varied, seeded algorithmic procedural stage (`generateFallbackLevel`) that always passes `validateLevel()` with 0 errors.

### Testing with a Live AI Endpoint (Local Dev)
Copy `.env.example` to `.env.local` (never committed) and point `FREELLMAPI_URL` at FreeLLMAPI (`http://localhost:3001`) or any OpenAI-compatible `/v1` server, then run `npm run dev`. Stop the server anytime to verify instant offline fallback.

---

## Verification & Unit Tests

Run the full pre-submission gate:

```bash
npm run check
```

Verifies:
- `Decodify` identity preserved (`package.json`, `index.html`, `README.md`, `BootScene.ts`)
- Zero hardcoded API keys in `src/`
- All 6 campaign levels pass `npm run validate` with **0 errors, 0 warnings**
- Strict TypeScript check (`tsc --noEmit`)
- **10 Vitest unit test suites (43 tests)** covering math, entity registry, level validation, save manager + medals, phase shift logic, cursor-reactive floating tile math & placement safety, Echo Glitch ring-buffer replay, telemetry/offline oracle, AI Cipher Forge sanitizer & procedural generator, and full campaign validation
- Production bundle (`npm run build` → `dist/`)

---

## Assets & Credits

- **Visuals:** 100% original procedural HTML5 Canvas sprites & Phaser Graphics parallax backgrounds generated at runtime in `src/core/textures.ts` and `src/core/background.ts` (zero external licensed art dependencies).
- **Typography:** **Silkscreen** pixel typeface by Jason Kottke (`public/fonts/Silkscreen-Regular.ttf`, `Silkscreen-Bold.ttf`), licensed under the **SIL Open Font License 1.1** (`public/fonts/OFL.txt`) — bundled locally for 100% offline play.
- **Audio:** 100% original procedural Web Audio API synthesizer (`src/systems/AudioManager.ts`) requiring zero external audio files.
- **Starter Base:** Built on the official `Forkship/Decodify_Starter` (Phaser 3.90 + Vite 8 + TypeScript 5.9).
