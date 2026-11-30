# Ruang Periksa v4.3 — Espresso Editorial Palette, Studio Layout & True Hands-On Cooking Mama Overhaul

> **For GPT Work 6.2 Sol Ultra (and parallel subagents):** Re-clone `https://github.com/Fafauzif/ruang-periksa.git` fresh from `main` (`a5082de+`) first. Execute this plan with **parallel subagents** (1. Espresso Palette & Anti-Slop CSS Engineer, 2. 3-Column Studio Layout & Readability Engineer, 3. Hands-On Drag/Hover Cooking Mama & Widget Physics Engineer, 4. Clinical Flow & Self-Discovery Engineer, 5. Playwright Visual QA Critic). Before coding—and across **up to 4 self-improvement rounds**—actively hunt for any *additional* UX flaws, awkward copy, broken states, or visual slop beyond what is listed here, fix them, and deliver **`ruang-periksa-v4.3.zip`**.

**Goal:** Eliminate the green overload, nested AI-slop borders, and cramped bottom-left `Berkas klinis` layout; unify the entire app around a warm **Espresso & Linen Editorial** palette; and turn the procedural workbench (`implant`, `iud`, `apn`) and exam widgets into genuinely tactile, drag-and-hover **Cooking Mama** experiences.

**Architecture:** Refactor `:root` tokens in `src/styles.css` to Espresso & Linen Editorial and migrate all hardcoded green hexes in `procedures.css`, `study.css`, `labs3d/labs.css`, `widgets/widgets.css`, `desk.css`, and `station.css` to semantic variables. Restore a balanced 3-column desktop lab grid (`dossier | scene | bench`), add floating pointer-drag ghost sprites and hover tool cursors to `src/exam-gestures.js`, `src/procedures.js`, `src/procedures-game-stage.js`, and `src/widgets/index.js`, and connect counseling dialogue directly to workbench prerequisites.

**Tech Stack:** Vite 7, Vanilla ES modules + Pointer Events (`setPointerCapture`), Three.js (`.glb` labs), Web Audio (`src/effects.js`), GPT Image (`.webp` assets as needed), `node --test`, Playwright.

---

## Step 0: Fresh Re-Clone & Independent Self-Audit

```bash
rm -rf ruang-periksa
git clone https://github.com/Fafauzif/ruang-periksa.git
cd ruang-periksa
npm ci
```

After cloning, have an auditor subagent do its own independent sweep across every route, modal, 3D lab, flash-drill, and mobile viewport (`390×844`) to catch any extra issues we didn't list below and fold them into your fix pass.

---

## Global Constraints

1. **Preserve Auth, Supabase Schema & Legacy Saves:** Keep `signInWithPassword` in `src/storage.js`, `api/*` contracts, and all legacy station/action/intent IDs (`implant`, `iud`, `apn`, `cranial`, `motor-reflex`, etc.) plus `tests/procedures.test.js` compatibility.
2. **Espresso & Linen Editorial Palette (Ban Green Soup):**
   - Dark framing/backdrop: `--bg-ward-deep: #1b1613`, `--bg-ward-ambient: #251e19`, `--bg-ward-lit: #332922`, `--ward-vignette: #120e0c`, `--surface-hud: rgba(29, 23, 19, 0.90)`.
   - Paper surfaces: `--surface-paper: #f6efe0`, `--surface-paper-raised: #fdf8ed`, `--surface-paper-recessed: #ebe0ca`, `--surface-paper-tint: #e1d3b8`.
   - Ink: `--ink-primary: #241d17`, `--ink-secondary: #5a4f43`, `--ink-muted: #75695b`, `--ink-on-dark: #f7eedc`, `--ink-on-dark-muted: #d4c6b0`.
   - Accents: `--accent-brass: #dfa958`, `--accent-brass-hover: #ecc075`, `--accent-brass-deep: #8a561e`, `--accent-tile: #2c4f63` (slate-navy), `--tint-tile: #e3ebf0` (soft slate wash — **replaces mint green `#dce6dc` / `#e4f0df` / `#b9d6be`**), `--accent-terracotta: #a44834`, `--tint-terracotta: #f2d8cb`.
   - Kak Bidan cheer bubble: warm cream-gold `#fbf2dc` with slate-navy/espresso ink `#241d17` (never mint green!).
3. **Anti-Slop "One-Border-Max" Rule:** Use tonal surface elevation (`--surface-paper` vs `--surface-paper-raised` vs `--surface-paper-recessed`) + soft shadow instead of 5–7 nested `1px solid` boxes and `999px` pill stacks.
4. **Full Mouse + Touch + Keyboard Parity:** Dragging and hovering must work smoothly via Pointer Events without blocking vertical mobile page scrolling, alongside accessible keyboard fallbacks.
5. **Drop-In ZIP Output:** Deliver **`ruang-periksa-v4.3.zip`** rooted at the repo root (excluding `.git/`, `.env`, `.env.*` except `.env.example`, `node_modules/`, `dist/`, `geekymedics/videos/`).

---

## Review Focus

1. **Legacy Save & Test Compatibility:** `tests/procedures.test.js` (`act('step', ...)`, `act('tool', ...)`, `act('place', ...)`, `act('choice', ...)`) and older saved `attempt.workbench` records must continue passing and hydrating cleanly.
2. **Drag Ghost vs. Mobile Scroll:** Ghost tool dragging must use `setPointerCapture` + `touch-action: none` ONLY on the active dragged handle / interactive canvas (never on outer tray cards or page containers).
3. **OSCE Circuit Timer When Modal Closed:** Closing `Instruksi di depan pintu` (`reading`) must never silently start the 7-minute `exam` countdown on the Home screen without visible UI or user entry.
4. **Chat-to-Workbench Synchronization:** Counseling Ibu Sari/Nisa/Lila in dialogue (`explanation`, `consent`, `history`) must immediately credit the corresponding `Konseling dan kesiapan` rubric steps in the procedure workbench and unlock practice seamlessly.
5. **Readable Minimum Type & Contrast:** Zero body/helper text smaller than `0.8125rem` (`13px`) in active panels; zero pale-on-dark low-contrast pills.

---

### Task 1: Espresso & Linen Editorial Palette + Border De-Slopping

**Files:**
- Modify: `src/styles.css`, `src/station.css`, `src/procedures.css`, `src/study.css`, `src/labs3d/labs.css`, `src/widgets/widgets.css`, `src/desk.css`, `src/surfaces.css`

- [ ] **Step 1: Update `:root` tokens in `src/styles.css`**
  Apply the exact Espresso & Linen Editorial palette tokens above (`#1b1613` deep espresso backdrop, `#f6efe0` linen paper, `#2c4f63` slate-navy accent, `#e3ebf0` slate wash, `#dfa958` brass, `#a44834` terracotta). Update `--clinical-backdrop` pattern to a warm walnut/plaster micro-grain + subtle warm brass ambient pool so the dark espresso frame looks rich and crafted.
- [ ] **Step 2: Purge ALL hardcoded green hexes across secondary stylesheets**
  Replace all hardcoded greens in:
  - `src/procedures.css` (`#172e2b`, `#29594e`, `#27453d`, `#244039`, `#477366`, `#e4f0df`, `#dce8dc`, `#7d9b86`, `#b9d6be`, `#446358`, `#2d4c44`, `#597667`, `#daeadc`)
  - `src/study.css` (`#283a35`, `#23443d`, `#345149`, `#245148`, `#327567`, `#367365`, `#dcece2`, `#4f7864`)
  - `src/labs3d/labs.css` (`#435d4f`, `#374336`, `#3d6856`, `#273b31`, `#305949`, `#365c4d`, `#367365`)
  - `src/widgets/widgets.css` (`#315c4e`, `#244a3f`, `#3f6553`, `#dce6dc`, `#2c3e35`, `#a9baa3`, `#274b3f`)
  - `src/desk.css` & `src/station.css` (`#112625`, `#132220`, `rgb(23 46 43 / .88)`, `rgb(13 25 23 / .58)`)
  Replace them with semantic tokens (`--bg-ward-*`, `--surface-hud`, `--surface-paper-*`, `--accent-tile`, `--tint-tile`, `--accent-brass*`).
- [ ] **Step 3: Strip "box-inside-box" borders and pill stacks**
  - Flatten `.wb-guide` from a heavy dark boxed slab into a clean, light editorial header strip (warm linen/recessed paper with a subtle brass top rule or warm espresso accent bar — **not** a dark green box with inner bordered metric boxes + bordered mint bubble).
  - Replace `.wb-tray-table` double-bordered dark-green box (`procedures.css:446-452`) with a warm walnut/linen tabletop pad (`--surface-paper-recessed`) with clean silhouette drop-slots (zero `inset 0 0 0 3px` + outer border stack).
  - Remove `.pg-stage::after` dashed inner border (`procedures.css:503-511`) and redundant `1px solid` + `--highlight-paper` bevels on nested subpanels (`.wb-zone`, `.wb-guide-metrics > span`, `.exam-subpanel`, `.study-meter`, `.dossier-panel` inset border).
  - Convert pill stacks (`.wb-phase`, `.picker-filters button`, `.activity-choice span`) from `999px` bubbles into crisp editorial folder tabs (`var(--radius-sm)` or clean bottom-bar active indicator).

---

### Task 2: Balanced 3-Column Procedure Studio Layout & Readability Fix

**Files:**
- Modify: `src/station.css`, `src/procedures.css`, `src/procedures.js`, `src/main.js`

- [ ] **Step 1: Fix the broken `.lab .station-body` grid override**
  Remove the `:has(.wb-immersive)` override in `src/procedures.css:286-296` that shoved `#dossier` (`Berkas klinis`) into bottom-left row 2 with `max-height: 14rem`.
  Instead, implement clean, aligned breakpoints:
  - **`>= 1280px` (Desktop Studio):** 3 balanced columns: `dossier` (`clamp(250px, 20vw, 290px)`) | `scene` (`minmax(320px, 0.95fr)`) | `bench` (`minmax(420px, 1.15fr)`). Make `.dossier` `position: sticky; top: 12px; max-height: calc(100svh - 110px);` (removing `position: absolute; inset: 0` and `max-height: 14rem`) so `Berkas klinis` spans full comfortable reading height alongside the patient & workbench.
  - **`1024px–1279px` (Laptop):** 2 clean columns (`dossier 270px` left, `scene` + `bench` on right with a smooth top segmented toggle or comfortable scroll, zero crushed 220px stages).
  - **`<= 768px` (Tablet/Mobile):** Single-column flow with sticky HUD and aligned breakpoints (`1280px`, `1024px`, `768px`, `600px` — eliminate `605px` vs `600px` and `960px` vs `768px` mismatches).
- [ ] **Step 2: Fix `Meja alat` scroll & typography readability**
  - Make `Meja alat` / `Buka meja alat` in `src/main.js:1298` call `scrollIntoView({ behavior: 'smooth', block: 'nearest' })` before focusing.
  - Raise all `.75rem` helper/tab/status labels (`station.css`, `procedures.css`) to `>= 0.8125rem` (`13px`) with crisp `--ink-secondary` / `--ink-on-dark` contrast.
  - Ensure `.wb-guide-count` stays visible on mobile (`procedures.css:635`).

---

### Task 3: True Hands-On Cooking Mama Drag, Hover & Tactile Physics

**Files:**
- Modify: `src/exam-gestures.js`, `src/procedures.js`, `src/procedures-games.js`, `src/procedures-game-stage.js`, `src/procedure-frame.js`, `src/procedures.css`, `src/widgets/index.js`, `src/widgets/neuro-map.js`, `src/widgets/eye-ent.js`, `src/widgets/obgyn-exam.js`
- Create (GPT Image if needed): crisp transparent tool-in-hand sprites (`proc-tool-hand-palpate.webp`, improved tray/drape silhouettes if helpful)
- Test: `tests/procedures-games.test.js`, `tests/widgets.test.js`

- [ ] **Step 1: Upgrade `src/exam-gestures.js` with Real Floating Ghost Dragging**
  Add live `drag(source, x, y)` visual ghost rendering (`position: fixed; pointer-events: none; transform: translate(-50%, -50%) scale(1.08) rotate(-3deg); filter: drop-shadow(...)`), highlight valid drop targets with a warm brass glow on hover, snap tools smoothly into place (`playCue('step-ok')`), and wobble back cleanly on wrong slot. Remove the `225ms` `touchHold` delay on `[data-drag-tool]` handles (`touch-action: none` on the handle only) so touch drags start immediately.
- [ ] **Step 2: Upgrade `Siapkan baki` (`select-equipment` & `readiness`) into a Tactile Tabletop Tray**
  Replace nested rectangular boxes with a clean illustrated sterile drape + document clipboard showing dashed tool silhouettes; dragging/hovering an illustrated tool over its matching silhouette previews a brass snap ring and drops it cleanly into place (keep click-to-select + click-zone as accessible fallback so `tests/procedures.test.js` passes).
- [ ] **Step 3: Make Every Cooking Mama Mini-Game Continuously Live on Hover & Drag (Remove Cheat-Click Buttons)**
  - **Custom Floating Tool Cursor on Canvas:** When hovering or dragging inside `.pg-stage`, attach the active tool sprite (`marker`, `swab`, `syringe`, `trocar`, `gloved-hand`, `uterine-sound`, `inserter`, `scissors`, `warm-towel`) directly to the pointer so the player literally holds the instrument in their hand!
  - **`mark-site`:** Live caliper lines & `cm` distance readout from the medial epicondyle & bicipital sulcus follow pointer hover/move in real time; tap/press to ink-stamp the mark.
  - **`antisepsis`:** Live amber povidone wash brush painted along `pointermove` until 100% coverage -> brief evaporative dry animation -> drag syringe plunger continuously with live speed gauge & pale skin wheal (remove 1-click cheat buttons).
  - **`trocar-insert`:** Continuous subdermal glide along the arm groove with live skin-tenting glow + depth-band alert (`<0.15` or `>0.40`); remove the 4-click `+0.25` button.
  - **`verify-placement` / `palpate`:** Gloved-hand cursor glides along the arm skin; hovering over the buried rod's proximal & distal tips triggers a visual + tactile pulse ring so the player feels both ends before confirming.
  - **`sound-uterus` & `insert-iud`:** Constrain the instrument sprite strictly along `canalPoint(progress)` (never floating off-axis into blank space!), add a live depth-stop ring at `7.0 cm`, flash terracotta caution on fast push/overshoot, and render an on-canvas release trigger at `100%` so the IUD arms visibly unfold at the fundus (still preserving Ibu Nisa's mid-insertion pause cue!).
  - **`set-flange` & `trim-threads`:** Drag *only* the blue `.pg-flange` along the cm ruler (auto-locking at `7.0 cm`), pinch-fold the T-arms directly on canvas, and move live scissors along the cervical os with real-time `cm` readout + animated blade snip + falling cut thread pieces on `3.0 cm` tap/swipe.
  - **`newborn-warm-dry`:** Drag/wipe the warm towel over animated moisture droplets on `proc-stage-apn.webp` to dry the baby, drag the fresh dry wrap onto the baby, tap to count chest rise, and drag baby onto mother's chest for skin-to-skin!
  - **Convert Pure MCQ Procedure Steps (`implant.supervised` prompt/decision, `apn.support`, `apn.escalation`)** so each decision has tactile context/cards integrated cleanly rather than generic stacked radio buttons, while preserving `act('choice', ...)` test contracts.
- [ ] **Step 4: Add Tactile Hover/Drag Polish to Exam Widgets (`src/widgets/*`)**
  - Pass a floating tool ghost in `src/widgets/index.js` when dragging `[data-w-source]` (reflex hammer, penlight, tuning fork, SFH tape, Doppler, speculum).
  - Add hammer-swing + limb kick animation on `neuro-map.js`; sweeping penlight beam on `eye-ent.js` pupils + real circular 5×360° pointer rotation on `obgyn-exam.js` smear broom + live SFH tape drag & Doppler hot/cold signal meter + 512 Hz Web Audio hum on tuning fork!

---

### Task 4: Fix Flow Bugs, Chat-to-Workbench Sync & Self-Discovered Issues

**Files:**
- Modify: `src/main.js`, `src/extra-cases.js`, `src/procedures.js`, `src/circuit.js`, `src/drills.js`, `src/study-views.js`, `src/patient.js`, `src/labs3d/index.js`, `src/labs3d/uterus-lab.js`
- Test: `tests/procedures.test.js`, `tests/circuit.test.js`, `tests/drills.test.js`, `tests/station-view.test.js`

- [ ] **Step 1: Sync Counseling Chat -> Procedure Workbench**
  Map `explain` -> `explanation`, `consent` -> `consent`, `preferences` -> `symptoms`/`history` in `src/extra-cases.js` / `src/main.js` so counseling Ibu Sari/Nisa/Lila in dialogue automatically checks off `Konseling dan kesiapan` items and unlocks the hands-on procedure without double work. Also let chat replies during IUD `pause === 'requested'` nudge cleanly or synchronize with the pause resolution.
- [ ] **Step 2: Fix OSCE Circuit Timer & `Kembali ke langkah` Navigation**
  - In `src/main.js`, if the user closes the Circuit `reading` dialog, pause or show a clear persistent Home/HUD banner with resume/abandon controls — never silently start the 7-minute exam countdown behind a closed modal!
  - Preserve focus on the exited step in `src/procedures.js` when clicking `Kembali ke langkah`, and add a direct 1-click **"Lanjut ke [Fase Berikutnya] →"** CTA when completing a phase's final step.
- [ ] **Step 3: Polish Flash-Drills, 3D Labs, Debriefs & Settings**
  - Fix background Flash-Drill timer ticking when returning to deck list (`Kembali ke daftar` -> `Daftar set`), show a clear `"Waktu habis / Time's up"` banner on expiry, and show a celebratory summary card when scoring 100%.
  - Persist AI debriefs in `localStorage` / attempt metadata (`src/main.js`) so they survive reloads and Shift Journal reopens.
  - Remove raw USD per-million-token API pricing from Settings model descriptions (`src/patient.js:4-20`) — describe models in plain student-friendly terms (*"Cepat & seimbang / Fast & balanced"*, *"Ringan & hemat kuota"*, *"Untuk pertanyaan kompleks"*) aligned with `src/study-views.js` labels.
  - Keep basic non-leading history phrases visible in `Frasa` during timed OSCE mode (`src/patient.js` / `src/cases.js`), show a clear fallback note if WebGL `.glb` fails in `src/labs3d/index.js`, and fix `uterus-lab.js:149` view-switching during 2D quiz mode.
  - Normalize inconsistent bilingual strings (`Flash drills`, `Daftar set`, `Buka berkas pasien`) and add `nisa-neutral` / `nisa-speak` fallback polish if helpful.

---

### Task 5: Autonomous Deep Sweep + 4-Round Playwright QA + ZIP Delivery

- [ ] **Step 1:** Run `npm test` and `npm run build` — verify 100% pass with zero warnings/errors.
- [ ] **Step 2:** Run Playwright across **desktop (`1440×900`)**, **laptop (`1200×800`)**, and **mobile (`390×844`)** capturing screenshots of:
  - Nurses' Desk cover (confirming Espresso & Linen HUD/label harmony and crisp hover lift)
  - `Latihan pemasangan implan` (`Siapkan baki` + active `trocar-insert` + `verify-placement` in the new **3-column Espresso Studio layout**, verifying `Berkas klinis` is full-height and readable on the left!)
  - `Latihan pemasangan IUD` (`sound-uterus` + live Ibu Nisa pause + `trim-threads`)
  - `Asuhan Persalinan Normal` (`newborn-warm-dry` wipe + skin-to-skin)
  - `Pilih stasiun`, `Latihan kilat`, `Lab klinis 3D`, and `Pemeriksaan Neuro` (verifying zero green soup, zero box-in-box border slop, and smooth drag/touch interaction)
- [ ] **Step 3:** Independently hunt for any remaining layout, contrast, drag-feel, or flow flaws across up to **4 visual self-improvement rounds** until every screenshot looks genuinely cohesive, tactile, and joyful.
- [ ] **Step 4:** Package **`ruang-periksa-v4.3.zip`** cleanly at repo root (excluding `.git/`, `.env`, `.env.*` except `.env.example`, `node_modules/`, `dist/`, `geekymedics/videos/`).
