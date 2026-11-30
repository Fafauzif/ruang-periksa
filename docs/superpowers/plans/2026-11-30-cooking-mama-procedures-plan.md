# Ruang Periksa v4.2 — Cooking Mama Procedural Skills Implementation Plan & Master Prompt

> **For GPT Work 6.2 Sol Ultra (and parallel subagents):** Re-clone the repository fresh from GitHub first so you have every recent fix (`a0dd6eb` desk hover/open fix, `2d6308b` updated `Untukmu` note). Execute every task below using parallel subagents (1. GPT Image Asset Director, 2. Cooking Mama Procedure Engine & Mini-Games, 3. UI/CSS & Audio Juice Engineer, 4. Playwright Visual & Touch QA Critic) and run up to **4 visual self-improvement rounds** until every screen is crisp, playful, medically accurate, and bug-free. Deliver a clean drop-in **`ruang-periksa-v4.2.zip`**.

**Goal:** Transform Ruang Periksa's procedural skill stations (**IUD**, **Implant**, and **APN**) from button/checklist drawers into playful, tactile, step-by-step **Cooking Mama-style interactive mini-games** guided by an expressive illustrated clinical mentor — seamlessly styled in Ruang Periksa's warm teaching-hospital watercolor palette (teal, warm brass, parchment paper).

**Architecture:** Preserve all existing rubric action IDs (`select-equipment`, `hygiene`, `assessment`, `supervised`, `verify-placement`, `check-comfort`, `readiness`, `escalation`, `newborn`) and `updateProcedureWorkbench(entry, attempt, command, value, item)` contracts in `src/procedures.js` so existing Shift Journal saves and `tests/procedures.test.js` never break. Layer a dedicated tactile mini-game engine (`src/procedures-games.js` + `src/procedures.css`) over each procedural step: a top guide banner with timer/step pips, a reactive **Kak Bidan** mentor character box, interactive pointer/touch/keyboard tabletop stages powered by custom GPT Image sprites, and a 1–3 star Cooking Mama scorecard.

**Tech Stack:** Vanilla ES modules (Vite 7), HTML5 Canvas / SVG + Pointer Events (`setPointerCapture`, zero HTML5-only drag dependency), Web Audio chimes (`src/effects.js`), GPT Image (`.webp` sprites & stage plates), Node built-in test runner (`node --test`), Playwright visual QA.

---

## Step 0: Fresh Re-Clone (Mandatory First Step)

Because the repository was updated multiple times after v4.1 (desk folder/book hover fix + Mimi's `Untukmu` note), **do not reuse a stale clone**. Start clean:

```bash
rm -rf ruang-periksa
git clone https://github.com/Fafauzif/ruang-periksa.git
cd ruang-periksa
npm ci
```

---

## Global Constraints

1. **Preserve Auth, DB, and Legacy Saves:** Keep `signInWithPassword` in `src/storage.js`, all Supabase migrations, `api/` routes, and every legacy action/intent/station ID in `src/extra-cases.js` (`implant`, `iud`, `apn`) and `src/assessment.js`.
2. **Adapt Cooking Mama Energy into Ruang Periksa's Watercolor Aesthetic:** Borrow Cooking Mama's **top guide banner, expressive mentor reaction portrait + speech bubble, dotted-line tracing, step-by-step tactile tabletop mini-games, steady-hand meters, and star/stamp rewards** — rendered in warm hospital teal (`#172e2b`), brass (`#c9943d`), terracotta (`#b5543c`), and parchment (`#f6ecd6`), **never** neon pink DS gingham.
3. **Bilingual (Bahasa Indonesia + English) & Medically Accurate:** All mentor callouts, step banners, tool labels, and clinical tips must be bilingual (`id` / `en`) and faithful to Indonesian midwifery/clinical protocols (`Permenkes 21/2021`, `APN`, `Nexplanon` / `Copper-T` placement principles).
4. **Full Mouse + Touch + Keyboard Parity:** Every interactive step (trace, wipe, slide-depth, hold-steady, snip, palpate) must work smoothly with mouse drag, single-finger touch (without blocking vertical page scroll outside the active canvas), and accessible keyboard controls (arrow keys / step buttons / Space).
5. **Drop-In ZIP Output:** Package **`ruang-periksa-v4.2.zip`** rooted at the repo root (excluding `.git/`, `.env`, `.env.*` except `.env.example`, `node_modules/`, `dist/`, `geekymedics/videos/`).

---

## Review Focus

1. **Backward Compatibility of `updateProcedureWorkbench()` & Legacy Saves:** Existing tests in `tests/procedures.test.js` (`act('step', ...)`, `act('tool', ...)`, `act('place', ...)`, `act('choice', ...)`, `act('complete', ...)`) and older saved `attempt.workbench` objects must continue to pass and hydrate without throwing.
2. **IUD Live Patient Pause Interruption:** During the IUD insertion mini-game (`supervised`), reaching mid-insertion **must still trigger Ibu Nisa's pain pause cue** (`pauseLines.requested` -> `stop` -> `confirm` -> `finish`) before the `supervised` rubric step can complete.
3. **Touch Scrolling vs. Canvas Dragging:** Applying `touch-action: none` ONLY to the active mini-game canvas/draggable target (never on outer trays or buttons) so phone/tablet users can scroll the workbench freely.
4. **Reduced Motion & Sound Off Respect:** When `prefs.reduce` or `prefers-reduced-motion: reduce` is active, disable confetti/bounce/shake animations while keeping clear step badges; when `prefs.sound` is off, mute all Cooking Mama chimes.
5. **Mid-Step Failure / Retry Without Soft-Lock:** Overshooting the uterine sound (`> 9 cm` risk) or pushing the implant trocar too deep triggers a gentle Kak Bidan coaching cue (*"Pelan-pelan, terlalu dalam!"*) and lets the learner immediately retry that mini-step without resetting the whole station.

---

## File Structure

- **Create:** `public/art/mentor-*.webp` (4 expressions) + `public/art/proc-*.webp` (3 stage backgrounds + tool/instrument sprites)
- **Create:** `src/procedures-games.js` — Pure state & SVG/Pointer-event mini-game definitions for Implant, IUD, and APN (`mark-site`, `antisepsis-anaesthesia`, `trocar-insert`, `palpate-rod`, `sound-uterus`, `set-flange`, `trim-threads`, `newborn-warm-dry`), plus star scoring (`computeProcedureStars`)
- **Create:** `tests/procedures-games.test.js` — Unit tests for every mini-game state transition, precision bounds, retry recovery, and star rating
- **Modify:** `src/procedures.js` — Integrate the Cooking Mama top guide bar, reactive Kak Bidan mentor corner, mini-game stage host, and end-of-procedure Star Scorecard while keeping all existing `updateProcedureWorkbench` commands intact
- **Modify:** `src/procedures.css` — Styling for the Cooking Mama frame: top guide banner, mentor corner frame + speech bubble, interactive tabletop stage, precision gauge, dotted guide overlays, star stamp modal, and mobile/touch responsiveness
- **Modify:** `src/effects.js` — Add subtle Cooking Mama-inspired Web Audio chimes (`step-ok`, `snip`, `star-win`, `gentle-warn`) gated by `prefs.sound`
- **Modify:** `ART.md` & `README.md` — Document the new Cooking Mama mentor & procedure sprite assets

---

### Task 1: Generate Cooking Mama Mentor & Tabletop Procedure Assets with GPT Image

**Files:**
- Create: `public/art/mentor-guide.webp`, `public/art/mentor-cheer.webp`, `public/art/mentor-caution.webp`, `public/art/mentor-celebrate.webp`
- Create: `public/art/proc-stage-arm.webp`, `public/art/proc-stage-iud.webp`, `public/art/proc-stage-apn.webp`
- Create: `public/art/proc-tools-implant.webp` (or individual cropped transparent sprites: surgical marker, antiseptic swab, syringe, implant applicator, butterfly strip)
- Create: `public/art/proc-tools-iud.webp` (or cropped sprites: speculum, tenaculum, uterine sound with cm marks, IUD inserter + blue flange, Mayo scissors)
- Create: `public/art/proc-tools-apn.webp` (warm dry towel, suction bulb, cord clamp/scissors, baby blanket)
- Modify: `ART.md`

**Interfaces:**
- Produces: Static `.webp` image paths under `/art/mentor-*.webp` and `/art/proc-*.webp` consumed by `src/procedures.js` and `src/procedures-games.js`.

- [ ] **Step 1: Generate the expressive Clinical Mentor sprite sheet ("Kak Bidan")**
  Use GPT Image to paint a warm, charming, semi-chibi/storybook watercolor nurse-midwife mentor (*Kak Bidan*) wearing a neat teal scrub/kebaya-coat and small brass badge, matching the exact painterly texture of `nisa.webp` and `mira-*.webp`. Export 4 clean transparent-background `.webp` portraits (`320×320` or `400×400`): `mentor-guide.webp` (pointing/explaining), `mentor-cheer.webp` (big warm smile + sparkle), `mentor-caution.webp` (gentle raised-hand alert), `mentor-celebrate.webp` (clapping/thumbs-up with warm brass stars).

- [ ] **Step 2: Generate the 3 interactive tabletop stage plates (`16:10` `.webp`)**
  Generate clean, uncluttered top-down / 3/4-view clinical workbench plates with warm parchment/linen lighting:
  - `proc-stage-arm.webp`: Left inner upper arm resting gently on a sterile teal-blue drape over a warm examination pad (anatomical landmark: elbow/medial epicondyle subtly visible for the 8 cm measurement!).
  - `proc-stage-iud.webp`: Clean illustrated sagittal teaching-model cross-section of cervix, cervical canal, and uterine cavity on a teaching-lab mat (clearly readable for sounding depth & IUD arm deployment without graphic gore).
  - `proc-stage-apn.webp`: Split warm maternal/newborn resuscitation & drying mat with soft warm towel area and scale/clamp tray.

- [ ] **Step 3: Generate & crop transparent instrument sprites (`.webp`)**
  Generate crisp, readable watercolor instrument sheets and crop each tool cleanly with alpha transparency so players drag/slide real illustrated tools (applicator, uterine sound, scissors, marker, swab, syringe, towel) rather than flat icons. Verify no jagged halos or clipped edges.

- [ ] **Step 4: Document assets in `ART.md`**
  Add the `mentor-*` and `proc-*` asset rows to `ART.md`.

---

### Task 2: Build Cooking Mama Mini-Game Engine (`src/procedures-games.js`)

**Files:**
- Create: `src/procedures-games.js`
- Test: `tests/procedures-games.test.js`

**Interfaces:**
- Consumes: `entry.id` (`'implant' | 'iud' | 'apn'`), `attempt.workbench`, `language` (`'id' | 'en'`).
- Produces:
  - `procedureStages(stationId)` -> ordered list of Cooking Mama stages mapped to rubric `actionId`s
  - `mentorStateFor(stationId, workbench, language)` -> `{ mood: 'guide'|'cheer'|'caution'|'celebrate', banner: string, bubble: string, stepIndex: number, totalSteps: number }`
  - `updateMiniGame(stationId, workbench, stepId, input)` -> `{ workbench, completed?: boolean, grade?: 'perfect'|'good'|'retry', feedback: [id, en] }`
  - `renderMiniGameStage(stationId, workbench, stepId, language)` -> interactive HTML/SVG markup with `[data-pg-...]` hooks
  - `computeProcedureStars(entry, attempt)` -> `{ stars: 1|2|3, stamp: [id, en], perfectCount: number, totalStages: number }`

- [ ] **Step 1: Write failing tests in `tests/procedures-games.test.js`**
  ```js
  import { test } from 'node:test';
  import { equal, ok } from 'node:assert/strict';
  import { computeProcedureStars, mentorStateFor, updateMiniGame } from '../src/procedures-games.js';

  test('implant trocar insertion warns on excessive depth and succeeds inside subdermal band', () => {
    const tooDeep = updateMiniGame('implant', {}, 'trocar-insert', { progress: 1, depth: 0.92, steady: 0.9 });
    equal(tooDeep.completed, false);
    equal(tooDeep.grade, 'retry');
    const good = updateMiniGame('implant', {}, 'trocar-insert', { progress: 1, depth: 0.25, steady: 0.92 });
    equal(good.completed, true);
    ok(['perfect', 'good'].includes(good.grade));
  });

  test('iud uterine sounding measures depth within safe 6-9 cm band and warns on overshoot', () => {
    const overshoot = updateMiniGame('iud', {}, 'sound-uterus', { depthCm: 10.5, speed: 0.9 });
    equal(overshoot.completed, false);
    equal(overshoot.grade, 'retry');
    const measured = updateMiniGame('iud', {}, 'sound-uterus', { depthCm: 7.0, speed: 0.35 });
    equal(measured.completed, true);
    equal(measured.workbench.soundedCm, 7.0);
  });

  test('iud thread trim requires cutting near the 3 cm dotted guide', () => {
    const tooShort = updateMiniGame('iud', {}, 'trim-threads', { cutCm: 0.8 });
    equal(tooShort.grade, 'retry');
    const clean = updateMiniGame('iud', {}, 'trim-threads', { cutCm: 3.0 });
    equal(clean.completed, true);
  });

  test('star rating awards 3 stars when all stages finish cleanly without retries', () => {
    const score = computeProcedureStars({ id: 'implant' }, {
      done: { 'select-equipment': true, supervised: true, 'verify-placement': true },
      workbench: { grades: { 'select-equipment': 'perfect', 'mark-site': 'perfect', 'antisepsis': 'perfect', 'trocar-insert': 'perfect', 'verify-placement': 'perfect' } },
    });
    equal(score.stars, 3);
  });
  ```

- [ ] **Step 2: Run `node --test tests/procedures-games.test.js` and verify it fails**
  Expected: `ERR_MODULE_NOT_FOUND` for `../src/procedures-games.js`.

- [ ] **Step 3: Implement `src/procedures-games.js`**
  Implement tactile mini-games across all 3 procedures:
  - **Implant (`implant`) — 5 playful stages:**
    1. `select-equipment`: Visual tray drag-and-drop (kit, sterile gauze, instructions) with snap feedback.
    2. `mark-site`: **Dotted-line trace / tap** on `proc-stage-arm.webp` to mark the insertion point 8–10 cm above the medial epicondyle along the inner arm groove.
    3. `antisepsis`: **Circular swab scrub + slow anaesthetic glide** (move pointer/finger in circles to clear the target zone to 100%, then hold-and-slide syringe plunger smoothly).
    4. `trocar-insert` (completes `supervised` once `mark-site` & `antisepsis` are done): **Steady-hand subdermal slide** — drag the implant applicator along the dotted subdermal channel while keeping the depth meter inside the green/brass superficial band (`0.15–0.40`), avoiding muscle (`> 0.65`) or skin exit (`< 0.08`).
    5. `verify-placement`: **Fingertip palpation sweep** — glide finger across the arm skin to detect both ends of the rod, then confirm palpability.
  - **IUD (`iud`) — 5 playful stages (preserving the required pause flow):**
    1. `select-equipment`: Visual tray drag-and-drop (IUD kit, sterile gauze, instructions).
    2. `sound-uterus` (feeds `assessment`): **Gentle depth sounding** — slide the uterine sound slowly up the canal to the fundus (`6.5–8.5 cm` target, e.g. `7.0 cm`); rushing or pushing past `9.5 cm` triggers Kak Bidan's caution bubble.
    3. `set-flange`: **Slide the blue flange** on the inserter tube to lock at the exact measured depth (`7.0 cm`) and fold the T-arms into the tube.
    4. `insert-iud` (feeds `supervised`): **Slow insertion + Live Patient Pause!** — advance the inserter smoothly along the canal; at ~50%, **Ibu Nisa** raises her pause cue (*"Dok, terasa nyeri. Boleh kita berhenti sebentar?"*), **Kak Bidan** switches to `mentor-caution` (*"Berhenti dulu! Dengarkan Ibu Nisa."*), and once the user handles the pause (`stop` -> `confirm`), they finish advancing & releasing the arms!
    5. `trim-threads` (unlocks `check-comfort` / closure): **Dotted-line scissors snip** — slide/position Mayo scissors right onto the `3 cm` dashed guide line outside the external os and tap **Potong / Snip** (`cutCm` between `2.5` and `3.5 cm`).
  - **APN (`apn`) — Upgraded Cooking Mama stages:**
    - Keep `support`, `readiness` (visual maternal vs newborn sorting tray), `escalation`, `supervised`, and add a tactile **Warm & Dry Wipe + Breathing Check** (`newborn`) mini-game on `proc-stage-apn.webp` where the player swipes the warm towel across the newborn and selects breathing status!

- [ ] **Step 4: Run `node --test tests/procedures-games.test.js` and verify PASS**

- [ ] **Step 5: Commit `src/procedures-games.js` and `tests/procedures-games.test.js`**

---

### Task 3: Integrate Cooking Mama UI, Mentor Frame, Audio Chimes & Pointer Gestures

**Files:**
- Modify: `src/procedures.js`
- Modify: `src/procedures.css`
- Modify: `src/effects.js`
- Test: `tests/procedures.test.js`

**Interfaces:**
- Consumes: `src/procedures-games.js` exports, `playCue` from `src/effects.js`.
- Produces: Upgraded `renderProcedureWorkbench`, `updateProcedureWorkbench`, `bindProcedureWorkbench` keeping 100% compatibility with `tests/procedures.test.js` and `src/main.js`.

- [ ] **Step 1: Add playful sound cues in `src/effects.js`**
  Add `step-ok` (warm two-note marimba/chime), `snip` (crisp soft click), `gentle-warn` (soft wooden tap), and `star-win` (bright 3-note brass chord), all strictly honoring `soundEnabled`.

- [ ] **Step 2: Upgrade `src/procedures.js` layout to Cooking Mama dual-zone workbench**
  - **Top Banner:** Bold step header (`"1. Tandai titik insersi!"`), horizontal step-pip bar (`1..5` with done/active/locked icons), and live star/precision badge.
  - **Mentor Corner Card:** Shows the active `mentor-*.webp` portrait (animating smoothly on mood changes) + crisp speech bubble (`mentorState.bubble`).
  - **Interactive Tabletop Stage:** Renders either the visual drag-and-drop tray (with illustrated tool cards) OR the active Cooking Mama mini-game stage (`renderMiniGameStage(...)`), complete with pointer-capture gesture handling (`pointerdown`, `pointermove`, `pointerup`) + accessible keyboard/button fallback controls.
  - **End-of-Procedure Star Stamp Overlay:** When all workbench steps are done, display a celebratory Cooking Mama ribbon card (`1–3` stars, *"Selesai Sempurna!"* stamp, Kak Bidan `mentor-celebrate.webp`, and a button to check the patient/checklist).

- [ ] **Step 3: Craft `src/procedures.css`**
  Style the top guide banner, mentor corner frame, tabletop stage container (`border-radius`, subtle stitched/ruled lab mat frame, dotted SVG guide animations, glowing snap targets, precision gauge bar, star stamp celebration) in Ruang Periksa's exact teal/brass/paper palette. Ensure `touch-action: none` is placed **only** on active drag/trace canvases, and verify clean responsive layout down to `360px` mobile width.

- [ ] **Step 4: Run `npm test` and verify all existing `tests/procedures.test.js` + new `tests/procedures-games.test.js` pass**

---

### Task 4: 4-Round Visual Self-Improvement, Playwright QA & Drop-In ZIP Delivery

- [ ] **Step 1:** Run `npm test` and `npm run build` — verify 100% pass and zero Vite warnings/errors.
- [ ] **Step 2:** Capture Playwright screenshots on both **desktop (`1440×900`)** and **mobile (`390×844`)** across:
  - Implant station: Mentor banner + arm manikin marking/trocar insertion + end-of-procedure Star Stamp
  - IUD station: Uterine sounding gauge + live Ibu Nisa pain pause interruption + scissors `3 cm` thread trim
  - APN station: Maternal/newborn tray + warm-dry newborn mini-game
  - Verify existing Nurses' Desk cover (confirming `a0dd6eb` fix stays intact!) and active Neuro/OBGYN stations still work with zero regressions.
- [ ] **Step 3:** Run up to **4 critique-and-polish rounds** inspecting the real screenshots (checking sprite transparency, dotted guide contrast, speech bubble readability, mobile scrollability, and zero overlapping elements).
- [ ] **Step 4:** Package **`ruang-periksa-v4.2.zip`** at the repo root level (excluding `.git/`, `.env`, `.env.*` except `.env.example`, `node_modules/`, `dist/`, `geekymedics/videos/`) and present the download link with a brief summary of each round.
