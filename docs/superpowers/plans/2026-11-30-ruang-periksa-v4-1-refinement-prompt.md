# Ruang Periksa v4.1 — Swarm-Audited Visual, 3D, Dialogue & UX Refinement Prompt (for GPT Work 6.2 Sol Ultra)

> **Context:** We inspected your v4 build in the browser and ran a 4-agent codebase audit across Home/CSS, Modals/Widgets, 3D Labs, and Clinical Dialogue/AI. The new clinical scope is strong, **but v4 regressed into generic AI-slop in the Home Desk, stacked-row modals, primitive 3D spheres/blobs, flat green backdrop, frozen `Ide pertanyaan` chips, and several mobile/flow bugs.**
>
> Execute this refinement pass directly on your v4 workspace using **parallel subagents** (1. Home Desk & GPT Image Art Director, 2. High-Poly `.glb` 3D Anatomy Pipeline, 3. Editorial Grids, Backdrop & Widget UX Engineer, 4. Conversation-Aware `Ide pertanyaan` & Clinical/AI Engineer, 5. Playwright Visual QA Critic) and run **up to 4 visual self-improvement rounds**, inspecting real desktop (`1440×900`) and mobile (`390×844`) screenshots each round until every single issue below is completely resolved.

---

## Non-Negotiable Constraints (Do Not Break)
- **Leverage GPT Image aggressively (virtually unlimited generations):** Use GPT Image to regenerate/edit `public/art/nurses-station.webp` with all 7 clickable physical desk/room objects seamlessly painted into the scene (matching the exact warm sunlit watercolor style of v3), AND to generate bespoke watercolor editorial thumbnails for `Lab klinis 3D` cards, all 5 `Latihan kilat` decks, `Sirkuit OSCE` track cards, and any clinical sign plates or equipment sprites that elevate visual craft. Never settle for plain CSS boxes or generic Lucide icons where a handcrafted watercolor illustration belongs.
- **Keep Email + Password Auth (`signInWithPassword`)** — never revert to OTP/magic links.
- **Keep Supabase schema, legacy station/action/intent IDs, and `api/` contracts compatible** with existing cloud saves and the 4 OpenRouter models (`deepseek/deepseek-v4.1-flash-1017`, `qwen/qwen3.5-flash-02-23`, `google/gemini-3.1-flash-lite`, `anthropic/claude-sonnet-4.6`).
- **Bilingual (Bahasa Indonesia + English)** with natural clinical prose — zero AI-slop filler. Preserve the warm personal **"Untukmu / For you"** note.
- **Responsive (laptop, tablet, phone)** with mouse, touch (`>=44px` tap targets), and keyboard support.
- **Clean drop-in ZIP:** Output **`ruang-periksa-v4.1.zip`** rooted at the repo root (excluding `.git/`, `.env`, `.env.*` except `.env.example`, `node_modules/`, `dist/`, `geekymedics/videos/`), passing `npm test` and `npm run build` with zero errors.

---

## Pillar 1: Restore the Iconic Full-Bleed Nurses' Desk & `clip-path` Book/Folder Animation (Kill the 5-Card Bottom Bar!)

**Exact Audit Findings:**
- In v3 (`git show a25f282:src/station.css:1-85` and `a25f282:src/main.js:107-111`), `.desk` filled `100svh` edge-to-edge via `.desk-frame` (`width: max(100vw, calc(100svh * 1.777)); aspect-ratio: 1672 / 941`) and placed physical `.desk-object` hotspots (`desk-files`, `desk-book`, `desk-door`) using **`clip-path: var(--cut)` slices of `nurses-station.webp`** that physically lifted and tilted (`translateY(-5px) rotate(-1deg); filter: brightness(1.06)`) with floating paper/brass pills on hover/focus.
- v4 **deleted** `.desk-frame`, `.desk-object`, `.desk-files`, `.desk-book`, and `.desk-door` (`src/surfaces.js:23-49`, `src/station.css:1-33`), cropped `.desk-scene` to `63svh`, and made the generic 5-card `.desk-shortcuts` bar (`src/surfaces.js:39-48`, `src/station.css:71-130`) permanently visible on desktop. Also `.desk-letter-slot` leaves an awkward lonely cell at `<=1120px` (`src/station.css:131-134`) and `.desk-brand h1` is cramped on `360px` mobile (`src/station.css:48-51, 136`).

**Exact Fixes Required:**
1. **Restore the exact full-bleed `100svh` `.desk-frame` cover** — remove the top `.desk-header` bar bloat (keep only a clean floating `Pengaturan` button top-right) and **completely remove the permanent 5-card bottom SaaS strip on desktop**.
2. **Upgrade `public/art/nurses-station.webp` with GPT Image** (preserving the exact warm sunlight, teal wall, clinic door, brass lamp, manila folder, and green hardcover book) to naturally place **all 7 clickable physical objects** right on the desk/room, each wired with v3's **`clip-path: var(--cut)` physical lift-and-tilt hover animation**, subtle warm glow, floating paper/brass label pill, and a **smooth book/folder opening transition** on click:
   - **Manila patient folder** → `Pilih stasiun` (Patient Files)
   - **Green hardcover logbook** → `Buku jaga & Kesiapan` (Shift Journal + OSCE Readiness)
   - **Clinic door** → `Lanjutkan` (Continue active/last station)
   - **Vintage brass OSCE bell / desk timer** → `Sirkuit OSCE`
   - **Tied stack of clinical flashcards** → `Latihan kilat` (consistent naming — do not mix `Kuis tanda klinis` and `Latihan kilat`)
   - **Small sculpted desktop anatomical model** → `Lab klinis 3D`
   - **Small folded cream handwritten note beside the lamp** → `Untukmu`
3. On narrow mobile viewports (`<=768px`) where spatial hotspots could crowd, keep the full-bleed atmospheric desk art visible and provide a clean, non-cluttered floating index drawer/pill toggle; clamp `.desk-brand h1` to `clamp(2.6rem, 7vw, 6rem)`.

---

## Pillar 2: Breathtaking Sculpted `.glb` 3D Clinical Models (Strictly Ban Primitive Spheres & Torus Blobs!)

**Exact Audit Findings:**
- `src/labs3d/renderer-utils.js:14-27` builds all anatomy from stretched `SphereGeometry` and 8-segment `TubeGeometry`.
- `src/labs3d/uterus-scene.js:9-70` squashes 4 separate `LatheGeometry` profiles with visible seams, no internal cavity cutaway, fork-like 5-tube fimbriae, flat translucent ellipsoid broad ligament, and **zero 3D markers**.
- `src/labs3d/labour-scene.js:7-63` builds a snowman-ellipsoid fetus with a green ellipsoid cloth, ellipsoid fontanelles, only a sagittal suture (no coronal/lambdoid sutures), and a 2-ellipsoid pelvis missing iliac crests, **ischial spines (Station 0)**, obturator foramina, sacral promontory, and pubic arch.
- `renderer-utils.js:61-89` has no IBL/normal/AO maps, `orbit.enableDamping = false`, hard camera snaps on `stage.view()`, overlapping 2D-projected markers with no depth occlusion, `uterus-scene.js:80-81` overwrites material color to flat orange on selection, `uterus-lab.js:85` disables clicking the 3D model during quiz mode, `labour-lab.js:122-130` runs a choppy `1700ms` interval + `920ms` lerp, `content.js:74-82` uses static `.slice(0,3)` distractors, and `labour-lab.js:86` rebuilds hidden 2D `labourPlate` DOM on every frame.

**Exact Fixes Required:**
1. **Install and run Blender (`bpy`) / CadQuery / `trimesh` on your machine** to sculpt/generate **3 manifold, UV-unwrapped, anatomically accurate `.glb` assets** in `public/models/` (meshopt/Draco-compressed) loaded via Three.js `GLTFLoader`, with named nodes matching `structureId`s:
   - **`public/models/maternal-pelvis.glb`:** True anatomical bony pelvis — flared iliac wings/crests, ASIS, sacrum & sacral promontory, coccyx, **ischial spines**, obturator foramina, pubic rami/arch, symphysis fibrocartilage, plus toggleable pelvic plane rings (inlet, midpelvis, outlet).
   - **`public/models/fetus-term.glb`:** Sculpted term fetal skull with parietal eminences, **triangular posterior fontanelle**, **diamond anterior fontanelle**, **sagittal + coronal + lambdoid sutures**, brow/face profile, articulated flexed neck, shoulders, curved spine, and limbs.
   - **`public/models/uterus-pelvis.glb`:** Seamless sculpted pyriform uterus + cornua + toggleable sagittal cutaway (endometrium, myometrium, endocervical canal, internal/external os), pleated fimbriae, textured ovaries, draped translucent broad ligament (`MeshPhysicalMaterial` sheen/transmission), round/ovarian/uterosacral/cardinal ligaments, bladder, pouch of Douglas, and uterine artery crossing *over* the ureter.
2. **Museum-Grade Warm Medical Atlas Shading & UX:**
   - Bake 1K–2K albedo/normal/roughness/AO maps in warm anatomical atlas tones matching `#f6ecd6` parchment, add `RoomEnvironment` + `PMREMGenerator` studio IBL + soft contact shadow, and highlight selected structures via **emissive rim + dimming unselected siblings** (never flat orange color overwrite).
   - Enable `orbit.enableDamping = true`, smooth camera/target tweening on view presets and structure focus, and **occlusion-tested + collision-resolved 3D markers** in BOTH labs.
   - Replace the choppy `1700ms` interval in `labour-lab.js` with a **continuous spline-driven birth-canal animation** (Curve of Carus) scrubbed smoothly by a timeline slider across all 7 Cardinal Movements.
   - Enable **click-directly-on-3D-model** answering in `uterus-lab.js` quiz mode, randomize quiz distractors in `content.js`, and skip `labourPlate()` DOM writes while 3D is active.
   - **Mandatory screenshot check:** If any 3D bone or organ still resembles primitive spheres/cylinders/tori, reject it and re-sculpt before moving on.

---

## Pillar 3: Anti-Slop Editorial Card Grids & Expanded Flash-Drills

**Exact Audit Findings:**
- `Latihan kilat` (`src/study-views.js:58-68`, `src/study.css:25-32`) and `Lab klinis 3D` (`src/study-views.js:110-116`) render as generic stacked full-width beige `.paper-control` rows with zero thumbnails — even though `plate-fetal-positions.webp` and `plate-uterus-anatomy.webp` already exist!
- `Sirkuit OSCE` (`src/study-views.js:19-41`) uses two plain `<select>` dropdowns with no station previews or total time; `renderCircuitPhase` shows plain text without station art or a stepper.
- `src/drills.js:16-73` has only **16 cards total** (3–4 per deck) for a 2-minute timer, and only 3/16 have images; there is no "Back to decks" mid-drill and no missed-card rationale review on the results screen.
- Station Picker (`src/surfaces.js:120-177`) relies on `:target` (`src/surfaces.css:39-41`) which breaks active tab state on open, lacks search/filter, and uses unstyled native `<input type="radio">` in `.ticket-mode`.

**Exact Fixes Required:**
1. **`Lab klinis 3D`:** 2-column tall editorial showcase cards featuring bespoke **GPT Image watercolor atlas cover illustrations** (or upgraded high-res plates), 2-line clinical summary, interactive mode pills (`Jelajah 3D`, `Gerak Persalinan`, `Kuis Label`), and a brass launch CTA.
2. **`Latihan kilat`:** 2-column / 3-column visual deck grid with custom **GPT Image watercolor deck thumbnails**, track tag, card count, best score / mastery indicator, and estimated time. **Expand all 5 decks to 8–10 high-yield clinical cards each (40–50 cards total)** attaching visual `plate-*` / `equipment-*` art, add a mid-drill **"Kembali ke daftar"** button, and show **missed cards + clinical rationales** on the results screen.
3. **`Sirkuit OSCE` & `Pilih stasiun`:** Replace `<select>` dropdowns in `renderCircuitSetup` with visual segmented track cards (showing included stations + total duration like `3 × 8 mnt = 24 mnt`) and `3 Stasiun` / `5 Stasiun` cards; add a station stepper (`1..N`) + room/patient thumbnail in `renderCircuitPhase`. In `Pilih stasiun`, track active tab in JS (not `:target`), add quick filter pills (`Semua / Belum dilatih / OSCE / Prosedur`), and style `.ticket-mode` as tactile selection cards.
4. **`Kesiapan OSCE` & `Buku jaga`:** Upgrade milestone `<p>` tags into crafted achievement cards/badges and give `Buku jaga` entries clean visual hierarchy with mini score rings/bars.

---

## Pillar 4: Subtle Textured Clinical Backdrop & Typography Polish

**Exact Audit Findings:**
- `.station` (`src/station.css:151`) and `.review` (`src/surfaces.css:349`) sit on a flat dark-green radial gradient with zero grain, pattern, or warm bounce lighting.
- `h3` is excluded from display typography (`src/styles.css:49`); multiple micro-labels dip below 12px (`.69rem`–`.73rem` in `src/station.css:159, 174, 220, 312` and `src/surfaces.css:390`); `.exam-plate` overlaps `.observed` on `606px–1099px` viewports (`src/station.css:419-428`).

**Exact Fixes Required:**
1. Layer an ultra-subtle architectural clinical-tile / fine plaster-linen SVG pattern (`opacity: 0.04–0.06`) + warm overhead brass/amber ambient glow (`rgba(230, 182, 104, 0.06)`) behind `.station-stage` and `.review` + soft edge vignette (`#0d1917`), so the watercolor rooms feel nestled in a warm hospital ward rather than pasted onto flat CSS green.
2. Include `h3` in display typography where appropriate, floor every readable micro-label at `>= 0.75rem` (12px), and prevent `.exam-plate` / `.observed` overlap at `606px–1099px`.

---

## Pillar 5: Truly Conversation-Aware `Ide pertanyaan`, AI Routing & Clinical Rubric Fixes

**Exact Audit Findings:**
- `renderIdeas()` (`src/main.js:966-974`) renders a static list; `ask()` (`src/main.js:1114-1171`) **never calls `renderIdeas()`** and **never tracks `askedIntents`**.
- `implant` (Ibu Sari), `iud` (Ibu Nisa), and `apn` (Ibu Lila) share a static 4-item `commonProcedureChoices` (`src/extra-cases.js:168-173`) that omits `explanation` and `history`, so when Ibu Sari asks *"Saya khawatir kalau pola haid berubah..."*, `Ide pertanyaan` stays frozen on opening questions.
- `greeting` is in `src/patient.js:82` `patterns` but in **zero** cases' `topics`, so saying *"Halo / Selamat pagi"* offline triggers `"Maaf, Dok, pertanyaannya belum saya pahami"`.
- Missing local keywords: `pelvicQuestions.pregnancy` (`src/obgyn-cases.js:132`) omits `hamil`/`pregnant`; `obstetric-history.gestation` (`line 486`) omits `bulan`/`HPL`; `cervicalExam.bleeding` (`lines 256-260`) omits `menstruasi`/`flek`/`period`; `implant` (`src/extra-cases.js:237,239`) omits `pola haid`/`perdarahan`/`bleeding`. `patientReply()` (`src/patient.js:173-176`) always returns index 0 verbatim.
- `api/patient.js:84` omits `lastSpeech` when calling OpenRouter (so the classifier doesn't see what the patient just asked); `claimQuota` runs *before* `fetch` in `api/patient.js:115` and `api/coach.js:116` (burning quota on timeouts); `api/coach.js:131` has a tight `3700ms` timeout.
- Missing Geeky Medics rubric details: `pelvicQuestions` lacks `medications`/`allergies` (latex/lubricant); `obstetric-history` omits head trauma, photophobia, rash, urinary/bowel symptoms, and chest pain/breathlessness in `obstetric_warning` reply; `speculum-exam` omits groin lymph node / cough-for-prolapse check and wipes/dressing privacy cue; `lower-limb-neuro` lacks an explicit `ankle clonus` step.

**Exact Fixes Required:**
1. **Dynamic `nextSuggestions(caseData, attempt)` Engine:**
   - Persist `askedIntents: string[]` in `attempt` (`src/main.js:914, 1164`) and call `renderIdeas()` at the end of every `ask()`.
   - React immediately to `attempt.lastIntent` and `attempt.lastSpeech?.text` (e.g., when Ibu Sari asks about bleeding pattern changes, immediately surface direct counseling/reassurance chips addressing bleeding changes & when to return; after `explanation`, surface `consent`; after `symptoms`, surface focused history/red flags).
   - Progress cleanly across clinical phases (`opening` → `history` → `counsel` → `consent`), hiding already-asked chips so the tray always shows 3–5 fresh, context-relevant prompts.
   - Pass `lastSpeech` in `api/patient.js:84` and optionally return `nextIntents` from OpenRouter to re-rank suggestions when signed in, while keeping full offline intelligence via `nextSuggestions()`.
2. **Fix Offline & AI Routing Bugs:**
   - Support `greeting` cleanly across all stations (never return `clarify` for *"Halo / Selamat pagi"*).
   - Add all missing OB/GYN keywords, add `medications`/`allergies` to `pelvicQuestions`, rotate/vary repeat replies in `patientReply()`, move `claimQuota` to charge only on successful provider response (or non-timeout), raise `api/coach.js` timeout from `3700ms` to `6500ms`, and remove the clunky technical `"Pasien memakai jawaban lokal."` toast (`src/main.js:1147-1150`) in favor of a quiet subtle badge.
3. **Close Geeky Medics Rubric Gaps:** Add the missing `obstetric-history`, `speculum-exam`, and `lower-limb-neuro` (ankle clonus) topics/steps cleanly while preserving all legacy action/intent IDs.

---

## Pillar 6: Critical Flow & Mobile/Touch Widget Bugfixes

**Exact Audit Findings & Fixes:**
1. **OSCE Circuit Dead End (`src/main.js:625-627`, `src/study-views.js:28-56`):** Add a clear **"Hentikan & mulai ulang sirkuit / Abandon circuit"** button with confirmation during `reading`, `exam`, and `between` phases so users are never trapped.
2. **Mobile Scroll & Touch Targets (`src/widgets/widgets.css:101-102, 172-186, 353-356`):** Remove `touch-action: none` from `[data-w-source]` (apply only during active drag) so mobile scrolling is never blocked; enlarge `.exam-map-pin` to `>=44px × 44px` and space out overlapping upper-limb neuro pins (`thumb-abduction`/`C6`, `finger-abduction`/`C8`). Keep the MRC grader visible alongside/inline on mobile.
3. **Smooth Exam Widget Flows:**
   - Replace clicking `collect-smear` **5 separate times** on the exact same button (`src/widgets/obgyn-exam.js:213-217`) with a single smooth rotary/progress interaction (`Putar 5×360°`).
   - Show the full speculum/swab step sequence overview (`lines 124-150`) instead of hiding upcoming steps, and add a clear 3-step bar (`1. Ukur TFU → 2. Leopold 1–4 → 3. Auskultasi DJJ`) on Pregnant Abdomen.
   - Upgrade `src/procedures.js` to support pointer tap/drag smoothly on touchscreens, make `.wb-phases` horizontal pills, and show lock reasons inline instead of below-the-fold `.wb-attention`.
   - Highlight the dioptre slider in `src/widgets/eye-ent.js:112-115` when out of range and make fundoscopy panning smooth instead of snapping to 3 discrete points.

---

## Mandatory 4-Round Visual Self-Critique & Delivery Protocol

Before packaging `ruang-periksa-v4.1.zip`, execute up to **4 structured self-improvement rounds**:
1. Run `npm test` (including new unit tests for conversation-aware `Ide pertanyaan` on Ibu Sari's bleeding concern, offline `greeting`, Circuit abandon/reset, expanded 40–50 drill cards, and 3D `.glb` loader/fallback) and `npm run build` — must pass 100%.
2. Capture Playwright screenshots (desktop `1440×900` + mobile `390×844`) of:
   - Full-bleed Nurses' Desk home screen (confirming zero 5-card bottom strip + visible clickable desk objects + hover lift/tilt state)
   - `Lab klinis 3D` editorial card grid + **both live 3D `.glb` labs** from 2 angles each (confirming real sculpted anatomy, sutures/fontanelles, ischial spines, zero primitive blobs)
   - `Latihan kilat` illustrated card grid + `Sirkuit OSCE` visual setup
   - Active Station workspace (confirming subtle textured dark-teal backdrop + clean framing)
   - Active Ibu Sari dialogue right after her bleeding-pattern worry (confirming `Ide pertanyaan` dynamically switched to contextual bleeding-counseling replies)
3. Critically audit every screenshot as a senior design director and clinical educator; fix every visual, 3D, layout, or UX flaw and repeat up to **4 rounds** until genuinely breathtaking.
4. Package the final drop-in **`ruang-periksa-v4.1.zip`** and summarize what each round improved.
