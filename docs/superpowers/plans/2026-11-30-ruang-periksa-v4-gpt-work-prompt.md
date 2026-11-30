# Ruang Periksa v4 — Master Prompt & Implementation Plan (for GPT Work 6.2 Sol Ultra)

> **Instructions for GPT Work 6.2 Sol Ultra:** Follow this document end-to-end as your complete engineering, clinical content, art-direction, and delivery plan. Do not stop after planning — clone the repository, perform the deep analysis, generate all GPT Image assets, implement every phase with tests, verify `npm ci`, `npm test`, and `npm run build`, and package the final drop-in ZIP archive.

**Goal:** Transform **Ruang Periksa** (`https://github.com/Fafauzif/ruang-periksa.git`) from a 5-station OSCE prototype into a flagship, deeply interactive, bilingual (Bahasa Indonesia / English) OSCE clinical-skills simulator covering all **Neurological** and **Obstetrics & Gynaecology** examinations from the 23 Geeky Medics transcripts in the repository (plus the 3 existing midwifery/procedure stations), complete with tactile exam widgets, stylized Three.js 3D clinical labs, Spot-the-Sign flash-drills, Full OSCE Circuit mode, an OSCE readiness dashboard, and a rich library of cohesive GPT Image watercolor assets.

**Architecture:** Vanilla ES-module Vite 7 frontend (`src/`) + Vercel Node.js serverless functions (`api/`) + Supabase Auth (`signInWithPassword`) and Postgres cloud sync (`practice_attempts`, `ruang_periksa_ai_quota`). Heavy 3D labs (`three`) are code-split via dynamic `import()` so the initial bundle remains fast on laptops, tablets, and phones.

**Tech Stack:** Vite 7, Vanilla JS/CSS (modularized cleanly under `src/`), Three.js (lazy-loaded for stylized 3D clinical labs), `@supabase/supabase-js`, `@google/genai`, OpenRouter, `lucide-static`, Node built-in test runner (`node --test`).

---

## Step 0: Clone & Deep Analysis (Required Before Writing Code)

1. Clone the repository:
   ```bash
   git clone https://github.com/Fafauzif/ruang-periksa.git
   cd ruang-periksa
   ```
2. Perform a thorough, deep analysis of:
   - **Codebase:** `package.json`, `index.html`, `README.md`, `ART.md`, `supabase/migrations/`, `api/*`, `src/*`, `tests/*`, and existing `public/art/*.webp` assets.
   - **All 23 Geeky Medics transcripts** in `geekymedics/transcripts/neuro/` (13 files) and `geekymedics/transcripts/obgyn/` (10 files), plus the YouTube URLs in `geekymedics/urls_neuro.txt` and `geekymedics/urls_obgyn.txt`.
   - Extract exact clinical sequences, OSCE rubric steps, red flags, patient phrasing, physical examination signs, equipment lists, and teaching points from every single transcript. Where visual posture/manoeuvre reference is helpful (e.g. Dix-Hallpike positioning, Leopold's 4 grips, Rinne/Weber placement, Cusco's speculum angle, cardinal movements of labour), inspect/reference the clinical mechanics accurately so every station, widget, and illustration is medically faithful.

---

## Global Constraints (Non-Negotiable)

1. **Preserve Email + Password Authentication:** Keep `signInWithPassword` in `src/storage.js` and the `#auth-email` / `#auth-password` login form in `src/main.js`. **Do NOT revert to passwordless OTP or magic links.**
2. **Preserve Database & Save Compatibility:** Do not alter the Supabase schema (`public.practice_attempts`, `save_practice_attempt`, `public.ruang_periksa_ai_quota`, `claim_ruang_periksa_ai_quota`) or localStorage save keys. Keep all legacy station/action/intent IDs (`motor-reflex`, `cranial`, `implant`, `iud`, `apn` and their variants) readable so existing Shift Journal attempts never break.
3. **Preserve Vercel + API Contract & Fix Timeout:** Keep `api/_access.js`, `api/patient.js`, `api/coach.js`, `api/transcribe.js`, and the 4 OpenRouter models (`deepseek/deepseek-v4.1-flash-1017`, `qwen/qwen3.5-flash-02-23`, `google/gemini-3.1-flash-lite`, `anthropic/claude-sonnet-4.6`). Increase the OpenRouter fetch timeout in `api/patient.js` from `2800ms` to `6500ms` (and keep graceful fallback to `resolveLocal` on failure) so live AI responses stop timing out prematurely.
4. **Cohesive Visual Identity:** Elevate — do not abandon — the warm teaching-hospital watercolor aesthetic documented in `ART.md`: teal persistent navigation, warm brass primary CTAs, warm paper surfaces, `Fraunces` (headings), `Plus Jakarta Sans` (UI & dialogue), `IBM Plex Mono` (timers & scores), and Lucide icons. Every new GPT Image asset AND every Three.js 3D lab must match this warm illustrated clinical aesthetic.
5. **Bilingual & Humanized Copy:** Every new station, widget, drill, debrief, and UI label must support both **Bahasa Indonesia** and **English** cleanly, written in natural clinical prose with zero AI-slop clichés, no filler buzzwords, and no generic SaaS marketing copy. Preserve and gently expand the personal **"Untukmu / For you"** encouraging warmth (including the existing note in `src/main.js`).
6. **Responsive (Laptop + Tablet + Phone):** All layouts, drawers, drag/tap workbenches, 2D body maps, and 3D viewports must work smoothly with mouse, keyboard, and touch screens.
7. **Clean Drop-In ZIP Output:** Output a single ZIP file (`ruang-periksa-v4.zip`) whose root matches the repository root (`package.json`, `index.html`, `src/`, `api/`, `public/`, `tests/`, `supabase/`, `README.md`, `ART.md`) so the user can extract directly into their local repo and click **Replace All**. Exclude `.git/`, `.env`, `.env.*` (keep `.env.example`), `node_modules/`, `dist/`, and `geekymedics/videos/`.

---

## Review Focus (Edge Cases & Failure Modes to Pin with Tests)

1. **Legacy Save Compatibility:** Loading a v2/v3 `practice_attempts` payload (`cranial`, `motor-reflex`, `implant`, `iud`, `apn`) in Shift Journal, Review, and Needs-Practice retry must succeed with zero runtime errors.
2. **WebGL / Mobile Fallback for 3D Labs:** If WebGL is unavailable or reduced-motion is enabled, the 3D Fetal Positions/Labour Lab and 3D Uterus Anatomy Explorer must degrade cleanly to interactive 2D illustrated fallback views without crashing.
3. **Touch & Keyboard Accessibility on All Interactive Widgets:** Every draggable/clickable exam widget (dermatome map, Leopold abdomen, speculum/smear workbench, tuning fork, ophthalmoscope, breast palpation) must support pointer tap, drag, and keyboard selection.
4. **AI / Offline Graceful Degradation:** When signed out or when `/api/patient` / `/api/coach` / `/api/transcribe` fails, all new stations must still deliver accurate local intent matching, authored clinical observations, rubric scoring, and local tutor hints.
5. **OSCE Circuit Timer & State Persistence:** Refreshing mid-circuit or mid-station must preserve progress, elapsed time, and completed stations without corrupting individual attempt records.

---

## Target File Structure

Keep modules focused and clean (split `src/main.js` where it has grown unwieldy):
- `src/cases.js`, `src/neuro-cases.js` (new), `src/obgyn-cases.js` (new), `src/extra-cases.js`, `src/variants.js` — All 3 tracks of stations + clinical encounter variants.
- `src/widgets/` (new directory):
  - `src/widgets/neuro-map.js` — Clickable Dermatome / Myotome / Reflex body map + MRC 0–5 power grader.
  - `src/widgets/eye-ent.js` — Swinging-flashlight RAPD pupil test, ophthalmoscope dial + fundus viewer, Rinne & Weber tuning fork simulator, Dix-Hallpike & Epley positioning sequencer.
  - `src/widgets/obgyn-exam.js` — Leopold Manoeuvres & SFH tape interactive abdomen, Speculum / Smear / Swabs tactile workbench, Breast 4-quadrant + axilla palpation map.
  - `src/widgets/widgets.css` — Cohesive warm paper/brass/teal styling for all interactive exam widgets.
- `src/labs3d/` (new directory, dynamically imported):
  - `src/labs3d/labour-lab.js` — Stylized Three.js 3D Fetal Positions (LOA, ROA, LOP, ROP, breech, transverse) + animated 7 Cardinal Movements of Labour sequencer + interactive quiz.
  - `src/labs3d/uterus-lab.js` — Stylized Three.js 3D Uterus, Ovaries, Ligaments & Blood Supply explorer (from the 1666-word 3D Anatomy transcript) + click-to-inspect & label quiz mode.
  - `src/labs3d/renderer-utils.js` — Shared warm watercolor/toon material palette, lighting, orbit controls, reduced-motion & WebGL fallback.
- `src/drills.js` (new) — Quick-fire "Spot-the-Sign" & Clinical Flash-Drills (2-minute rapid OSCE drills across Neuro + OB/GYN).
- `src/circuit.js` (new) — Full OSCE Circuit Mode (multi-station timed mock exam with reading time, bell audio cue, and cumulative OSCE report card).
- `src/study-loop.js` (new) — OSCE Readiness Dashboard, per-track mastery rings, spaced-repetition "Needs Practice" queue derived from missed rubric items, and personal encouraging milestones.
- `src/patient.js`, `src/coaching.js`, `src/assessment.js`, `src/procedures.js` — Extended intent catalogs, rubric rules, and coaching references for all new stations.
- `src/surfaces.js`, `src/surfaces.css`, `src/station-view.js`, `src/station.css`, `src/styles.css`, `src/main.js` — Upgraded Nurses' Station hub with 3-track station browser, Readiness Dashboard, Drills, 3D Labs, and OSCE Circuit entry points.
- `public/art/*.webp` — Full GPT Image asset library (rooms, expressive patient character sheets, clinical sign plates, equipment sprites).
- `tests/*.test.js` — Unit & contract tests covering all new stations, widgets, drills, circuit logic, legacy save compatibility, and API contracts.

---

## Phased Implementation Plan

### Phase 1: Deep Clinical Extraction & Curriculum Architecture
**Files:** `src/neuro-cases.js`, `src/obgyn-cases.js`, `src/cases.js`, `src/variants.js`, `src/assessment.js`, `src/coaching.js`, `src/patient.js`
**Tests:** `tests/neuro-obgyn-cases.test.js`, `tests/assessment.test.js`

- [ ] **Step 1.1:** Map all 23 Geeky Medics transcripts into **3 organized tracks** in the station picker:
  1. **Neurology (`neuro`):**
     - Existing `cranial` (Cranial Nerve Examination — enriched with Rinne/Weber, Corneal Reflex, Pupillary Reflexes, and Hearing/Balance clips)
     - Existing `motor-reflex` (kept for backward compatibility)
     - **NEW `upper-limb-neuro`** (Full Upper Limb Neurological Examination: inspection, tone, MRC 0–5 power, biceps/triceps/supinator reflexes, coordination, light touch/pinprick/vibration/proprioception)
     - **NEW `lower-limb-neuro`** (Full Lower Limb Neurological Examination: gait & Romberg's test, inspection, tone, MRC 0–5 power, knee/ankle/plantar Babinski reflexes, heel-shin coordination, sensory modalities)
     - **NEW `eye-fundoscopy`** (Eye Examination, Visual Acuity/Fields, Pupillary Reflexes/RAPD, Red Reflex & Direct Ophthalmoscopy/Fundoscopy)
     - **NEW `dix-hallpike-epley`** (Dix-Hallpike Test & Epley Manoeuvre for BPPV)
  2. **OB/GYN Examinations (`obgyn`):**
     - **NEW `pregnant-abdomen`** (Obstetric Abdominal Examination: inspection, SFH tape measurement, Leopold's 4 manoeuvres — lie/presentation/engagement, fetal heart auscultation)
     - **NEW `speculum-exam`** (Speculum Examination: chaperone & consent, positioning, Cusco's speculum insertion/rotation/locking, cervical inspection, safe removal)
     - **NEW `bimanual-pv`** (Vaginal / Bimanual Examination: chaperone, external inspection, two-finger palpation of cervix/excitation/uterus/adnexa)
     - **NEW `cervical-smear`** (Cervical Screening / HPV Smear: speculum + 5×360° cytobrush technique + sample handling)
     - **NEW `vaginal-swabs`** (Vaginal Swabs / STI Screening: high vaginal swab + endocervical swab technique & labeling)
     - **NEW `breast-exam`** (Breast Examination: chaperone, seated + supine inspection, 4-quadrant + nipple palpation, axillary lymph nodes)
     - **NEW `obstetric-history`** (Obstetric History — Headache in Pregnancy: full history-taking OSCE screening for pre-eclampsia red flags — visual disturbance, epigastric/RUQ pain, oedema, reduced fetal movements, BP/proteinuria follow-up)
  3. **Procedures & Skills Lab (`procedures`):**
     - Existing `implant`, `iud`, `apn` (preserved & visually elevated).
- [ ] **Step 1.2:** Author at least 2 realistic clinical encounter variants per major new station (normal vs classic pathology, e.g., UMN vs LMN lesion, BPPV right posterior canal, conductive vs sensorineural hearing loss, breech vs cephalic LOA, pre-eclampsia red flags vs benign tension headache) with bilingual (ID/EN) patient topics, suggestions, exam findings, and rubric scoring.
- [ ] **Step 1.3:** Write tests verifying every station achieves a 100% score on a valid action sequence, has bilingual fields, and preserves all legacy station IDs.

---

### Phase 2: Limitless GPT Image Visual Library & Art Direction
**Files:** `public/art/*.webp`, `ART.md`

Generate a cohesive, publication-grade watercolor teaching-hospital asset library using GPT Image, matching the exact lighting, paper warmth, and brush texture of `public/art/nurses-station.webp`, `exam-room.webp`, and `mira-*.webp`:
- [ ] **Step 2.1 — New Clinical Rooms (16:9 WebP):**
  - `room-neuro-clinic.webp` (warm neurology exam room with reflex hammer, tuning fork, Snellen chart)
  - `room-antenatal.webp` (warm OB/GYN antenatal clinic room with exam couch, privacy curtain, Doppler/tape)
  - `room-eye-ent.webp` (dimmable ophthalmology/ENT bay with Snellen chart & ophthalmoscope)
  - `room-consultation.webp` (warm history-taking consultation desk for Obstetric History)
- [ ] **Step 2.2 — Expressive Patient Cast (Transparent WebP Sprites, 3–4 poses each: neutral, speaking, uncomfortable/cue, reassured):**
  - Distinct, respectful, diverse characters for the new Neuro & OB/GYN stations (e.g., *Pak Hendra* for Upper/Lower Limb Neuro, *Ibu Maya* for Pregnant Abdomen, *Ibu Nadia* for Obstetric History / Headache in Pregnancy, *Mbak Tari* for Eye/Fundoscopy, *Pak Bima* for Dix-Hallpike/BPPV, *Ibu Clara* for Breast/Gynae counseling).
- [ ] **Step 2.3 — High-Clarity Clinical Sign Plates & Diagrams (WebP):**
  - `plate-fundus-normal.webp`, `plate-fundus-papilloedema.webp`
  - `plate-pupils-normal.webp`, `plate-pupils-rapd.webp`
  - `plate-gait-romberg.webp`, `plate-dix-hallpike-steps.webp`
  - `plate-leopold-grips.webp`, `plate-fetal-positions.webp`
  - `plate-speculum-view.webp`, `plate-breast-quadrants.webp`
  - `plate-uterus-anatomy.webp` (also serves as 2D fallback for 3D lab)
- [ ] **Step 2.4 — Equipment Sprites (Transparent WebP):**
  - Tuning fork, tendon hammer, Snellen/Ishihara card, ophthalmoscope, Cusco's speculum, cytobrush, HVS/ECS swabs, Pinard stethoscope, fetal Doppler, measuring tape.
- [ ] **Step 2.5:** Optimize all assets to crisp, lightweight `.webp` files and document every new asset family in `ART.md`.

---

### Phase 3: Hands-On Interactive Clinical Exam Widgets
**Files:** `src/widgets/neuro-map.js`, `src/widgets/eye-ent.js`, `src/widgets/obgyn-exam.js`, `src/widgets/widgets.css`
**Tests:** `tests/widgets.test.js`

Embed tactile, scored mini-interactions directly inside the relevant stations (working seamlessly with mouse, touch, and keyboard, and feeding directly into the station's action record and rubric):
- [ ] **Step 3.1 — Neuro Body Map & MRC Grader (`neuro-map.js`):**
  - Interactive upper/lower limb SVG silhouette where the learner taps specific tendon reflex sites (biceps C5/6, triceps C7, supinator C5/6, knee L3/4, ankle S1, plantar/Babinski), sensory dermatomes, and grades muscle groups on the MRC 0–5 scale with animated reflex/strength feedback.
- [ ] **Step 3.2 — Eye & ENT Simulators (`eye-ent.js`):**
  - **Swinging-Flashlight Pupil Test:** Click/tap left/right eye to shine penlight and observe direct, consensual, and RAPD responses.
  - **Ophthalmoscope Dial & Fundus Viewer:** Adjust dioptre dial (green +10 for anterior segment → 0 for fundus) and pan across the fundus plate to inspect optic disc, vessels, and macula.
  - **Rinne & Weber Tuning Fork:** Place vibrating 512 Hz fork on mastoid vs air conduction and forehead; select clinical interpretation (normal / conductive / sensorineural).
  - **Dix-Hallpike & Epley Sequencer:** Step-by-step interactive head/body positioning sequence with nystagmus observation cue.
- [ ] **Step 3.3 — OB/GYN Interactive Workbenches (`obgyn-exam.js`):**
  - **Leopold's 4 Manoeuvres & SFH Tape:** Interactive pregnant abdomen canvas — drag tape from symphysis pubis to fundus (measure cm vs gestational age), execute Grips 1–4 to feel lie/presentation/engagement, and place Doppler/Pinard to auscultate FHR (with subtle heartbeat audio cue when sound is enabled).
  - **Speculum / Cervical Smear / Vaginal Swabs Workbench:** Equipment selection + chaperone/consent gate + interactive step workbench (warm/lubricate → insert at 45° → rotate horizontal → open & lock → 5×360° cytobrush or HVS/ECS swab → unlock & withdraw safely).
  - **Breast 4-Quadrant + Axilla Palpation Map:** Systematic quadrant-by-quadrant palpation grid + axillary lymph node groups so skipped quadrants are visibly tracked.

---

### Phase 4: Stylized Three.js 3D Interactive Clinical Labs
**Files:** `src/labs3d/renderer-utils.js`, `src/labs3d/labour-lab.js`, `src/labs3d/uterus-lab.js`
**Tests:** `tests/labs3d.test.js`

Add `three` to `package.json` and lazy-load all 3D modules via dynamic `import()` so initial page load stays lean:
- [ ] **Step 4.1 — Shared Stylized Renderer (`renderer-utils.js`):**
  - Warm clinical studio lighting, soft matte/toon shading matching the teal/brass/paper palette, smooth pointer/touch orbit controls, clean WebGL disposal on dialog/view close, and automatic 2D illustrated fallback if WebGL is unavailable.
- [ ] **Step 4.2 — 3D Fetal Positions & Cardinal Movements of Labour Lab (`labour-lab.js`):**
  - Built directly from `Mechanism of Labour & Fetal Positions` and `Types of Fetal Positions` transcripts.
  - Interactive 3D translucent maternal pelvis + stylized fetal model.
  - Toggle fetal positions (**LOA, ROA, LOP, ROP, Frank/Complete Breech, Transverse**) with clear anatomical landmark callouts (occiput, sacrum, anterior/posterior fontanelles).
  - Interactive **7 Cardinal Movements of Labour** timeline scrubber + play/step controls (**Engagement → Descent → Flexion → Internal Rotation → Extension → Restitution → External Rotation / Delivery**) + "Test Yourself" ordering & position identification quiz.
- [ ] **Step 4.3 — 3D Uterus, Ovaries & Pelvic Ligaments Explorer (`uterus-lab.js`):**
  - Built directly from the 1666-word `Anatomy of the Uterus | Ovaries | 3D Anatomy Tutorial` transcript.
  - Clickable 3D anatomical structures: fundus, body, isthmus, cervix, fallopian tubes (infundibulum/fimbriae, ampulla, isthmus), ovaries, broad ligament, round ligament, ovarian ligament, uterosacral ligament, cardinal/transverse cervical ligament, uterine/ovarian arterial supply, and pouch of Douglas.
  - Two modes: **Explore** (click any structure for bilingual clinical notes & OSCE relevance) and **Label Quiz** (highlight a structure and identify it).

---

### Phase 5: High-Yield OSCE Study Modes, Readiness Dashboard & UI/UX Elevation
**Files:** `src/drills.js`, `src/circuit.js`, `src/study-loop.js`, `src/surfaces.js`, `src/surfaces.css`, `src/main.js`, `api/patient.js`
**Tests:** `tests/drills.test.js`, `tests/circuit.test.js`, `tests/study-loop.test.js`, `tests/patient.test.js`

- [ ] **Step 5.1 — Quick-Fire "Spot-the-Sign" Flash-Drills (`drills.js`):**
  - 2-minute rapid drills with instant clinical rationale, organized by deck:
    1. *Cranial Nerve & Pupil Lesions*
    2. *Dermatomes, Myotomes, Reflexes & MRC Power*
    3. *Rinne, Weber & Dix-Hallpike / BPPV*
    4. *Fetal Positions & Cardinal Movements of Labour*
    5. *Pre-eclampsia Red Flags & OB/GYN Examination Steps*
- [ ] **Step 5.2 — Full OSCE Circuit Mode (`circuit.js`):**
  - Configurable 3-station or 5-station mock OSCE exam (choose *Neuro Circuit*, *OB/GYN Circuit*, or *Mixed Full OSCE*).
  - Includes 60-second **Door Brief / Reading Time**, 7-minute station timer, realistic Web Audio station bell between stations, and a **Cumulative OSCE Report Card** summarizing domain scores (Communication, Examination Technique, Clinical Findings, Closure/Safety) + weakest criteria.
- [ ] **Step 5.3 — OSCE Readiness Dashboard & Personal Study Loop (`study-loop.js`):**
  - Accessible from the upgraded Nurses' Station hub & Shift Journal.
  - Per-track mastery progress (Neurology, OB/GYN Exams, Procedures), **Spaced-Repetition "Needs Practice" Queue** automatically surfacing missed checklist criteria and weak flash-drill cards, and subtle **warm personal milestone notes** (preserving the existing *"Untukmu / For you"* heart/note with additional gentle encouraging messages unlocked at milestones like first 5 stations, first full circuit, 80%+ mastery).
- [ ] **Step 5.4 — UI/UX Polish & API Timeout Fix:**
  - Upgrade the Nurses' Station hub into a crisp, uncluttered clinical desk with clear entry points: **Patient Files (3-Track Station Browser)**, **OSCE Circuit**, **Flash-Drills**, **3D Clinical Labs**, **Shift Journal & Readiness**, and **Settings**.
  - Make the active station layout cleaner and more spacious on both desktop and mobile (collapsible clinical tray, clear step progress bar, subtle live AI vs Local indicator badge so the user always knows whether AI patient routing was active).
  - Bump OpenRouter timeout in `api/patient.js` from `2800ms` to `6500ms`.

---

### Phase 6: Verification & Drop-In ZIP Packaging
- [ ] **Step 6.1:** Run `npm ci` and verify all dependencies install cleanly with updated `package-lock.json`.
- [ ] **Step 6.2:** Run `npm test` — **every single test must pass** (including all existing tests and all new tests for Neuro/OBGYN stations, widgets, 3D lab logic/fallbacks, drills, circuit, study loop, and legacy save compatibility).
- [ ] **Step 6.3:** Run `npm run build` — verify zero build errors and confirm `three` is cleanly code-split into a lazy chunk.
- [ ] **Step 6.4:** Verify in a headless browser (or Vite preview check) that:
  - Nurses' Station loads with zero console errors on desktop and mobile viewports.
  - Email + password sign-in form renders cleanly in Settings/Account.
  - At least one new Neuro station, one new OB/GYN station, one Flash-Drill, one 3D Lab, and OSCE Circuit all render and respond to interaction cleanly.
- [ ] **Step 6.5:** Update `README.md` and `ART.md` to document all v4 stations, modes, 3D labs, and GPT Image assets.
- [ ] **Step 6.6:** Package the final drop-in archive **`ruang-periksa-v4.zip`** at the repo root level (excluding `.git/`, `.env`, `.env.*` except `.env.example`, `node_modules/`, `dist/`, and `geekymedics/videos/`) and present the download link to the user with a concise summary of everything added.
