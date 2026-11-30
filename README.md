# Ruang Periksa v4.3

Ruang Periksa is a bilingual OSCE simulator set in an Indonesian teaching hospital. Use the painted folder to choose a station. The desk objects also open your journal, timed circuits, flash-drills, and anatomy labs. On a phone, use the desk index. Bahasa Indonesia and English cover case briefings, patient dialogue, interactions, and feedback.

## Update an existing copy

Extract `ruang-periksa-v4.3.zip` into the existing repository root and replace matching files. `package.json`, `index.html`, `api/`, and `src/` should sit at the same level as before. Run `npm ci`, `npm test`, then `npm run build` before deploying.

Version 4.3 uses the same attempt keys and Supabase schema as earlier versions. Keep the Vercel domain and Supabase project to continue using those saves. A project that has deployed both included SQL migrations needs no new migration.

## Stations

| Track | Stations |
| --- | --- |
| Neurology | Motor power and reflexes, cranial nerves with corneal and hearing tests, upper-limb neurology, lower-limb neurology, eyes and fundoscopy, Dix–Hallpike and Epley. |
| Obstetrics and gynaecology | Pregnant abdomen, speculum examination, bimanual vaginal examination, cervical screening, vaginal swabs, breast examination, and obstetric history for headache in pregnancy. |
| Procedures | Contraceptive implant, IUD, and normal birth care (APN) simulation. |

The 11 new examination stations each have at least two fictional patient charts. The package includes 36 encounters across all 16 stations. Opening a station again rotates the chart. **Replay this case** returns to the same chart. Use the station's references and your programme's assessment rubric for supervised clinical practice. Case data, observations, and scoring come from authored material and do not depend on an AI response.

## Practice and review

- **Practice** is untimed, with coaching, a checklist, and a record of findings. **OSCE simulation** runs for seven minutes and **Competition simulation** for 14 minutes. Competition also accepts a written findings report. Implant, IUD and APN use the simulator's untimed procedure bench.
- **Exam workbenches** link body maps and instrument controls to the station rubric. Drag a tool from its handle or select the tool and target by tap or keyboard. The clinical tray provides station actions. The dossier keeps observations and dialogue.
- **OSCE circuit** links three or five timed stations in a neurology, obstetrics and gynaecology, or mixed circuit. Each station has a one-minute door brief and a seven-minute exam. Closing the door brief pauses its clock until you reopen the circuit. Turn on sound under Settings to hear the bell. The final report scores communication, examination technique, findings, and closure and safety. You can abandon a circuit during its door brief, examination, or station break. Submitted station results remain in the journal.
- **Flash drills** offer 46 bilingual cards across five two-minute decks, from cranial nerve signs to pregnancy red flags. Going back to the deck list pauses the clock. The cited rationale appears after each answer and in the missed-card review. **Readiness** uses completed attempts to show track mastery and brings missed criteria and cards back on a spaced schedule.
- **Clinical labs** include fetal orientation and cardinal movements of labour, plus uterine, adnexal, ligament and arterial anatomy. The atlas meshes, texture maps, and Three.js code load on demand. Each lab has an interactive 2D fallback for unsupported WebGL, failed model loads, or reduced-motion preferences.

The journal keeps each station's score, mode and whether a timed checklist was opened. Use **Needs practice** to retry a criterion. Circuit progress and flash-drill results stay in browser storage for the current account or guest session. Signed-in station attempt records can sync through Supabase.

## Guided procedure bench

Open **Meja alat / Procedure bench** in Implant, IUD, or APN. Counseling in patient chat counts toward the corresponding preparation steps. Follow Kak Bidan through the tabletop stages using a mouse or finger on the training mat, or use the labelled keyboard controls beneath it. Outside the mat, the workspace scrolls normally. In a sorting tray, drag from a tool handle or select the item and its destination.

Your rubric still records the original clinical actions. Tabletop progress and precision grades are saved with the attempt. A retry resets the relevant move and leaves completed work in place. When Ibu Nisa asks to pause, the inserter stays at its current position until you stop, check her comfort, and receive fresh consent. The practice scorecard shows one to three stars after closure. The elapsed clock tracks practice time, and the result is based on accuracy and retries.

## Procedure lab references

The workbench teaches supervised manikin practice. Its precision meter and star rating describe performance in the simulation. For patient care, use the instructions for the device in use, your facility protocol and training under a qualified supervisor. The Indonesian regulatory reference is Permenkes No. 2 Tahun 2025 on reproductive health services. It revoked Permenkes No. 21 Tahun 2021. [Kementerian Kesehatan RI](https://jdih.kemkes.go.id/documents/peraturan-menteri-kesehatan-nomor-2-tahun-2025) · [JDIH BPK](https://peraturan.bpk.go.id/Details/314519/permenkes-no-21-tahun-2021)

- **Implant.** The teaching model uses the single-rod etonogestrel location over the triceps, approximately 8–10 cm proximal to the medial epicondyle and 3–5 cm posterior to the biceps–triceps groove. Check both ends by palpation once placed. [FDA Nexplanon label](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/021529s028lbl.pdf)
- **Copper IUD.** The manikin sounds to 7 cm. Its trim guide is 3 cm beyond the external os. The Paragard Classic label specifies a 6–9 cm sounding range for interval placement and 3–4 cm of thread protruding into the vagina. Adjust to the individual measurement and device instructions, and pause when the patient asks. [FDA Paragard Classic label](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/018680s077lbl.pdf)
- **APN.** Prompt drying and breathing assessment guide care. Keep a well newborn warm skin-to-skin and avoid routine suction. Call for help immediately if the newborn is not breathing or is gasping, and follow the resuscitation protocol. [WHO early essential newborn care](https://www.who.int/publications/i/item/9789290619659) · [AHA/AAP neonatal resuscitation](https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/neonatal-resuscitation)

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. The game and browser autosave work without accounts or API keys. Suggested questions, offline patient replies, rubric scoring, and reviewed tutor hints and examples are available in this mode. Audio transcription and OpenRouter features need the hosted functions and configuration below.

```sh
npm run build
npm run preview
```

Using the new package on the same browser and origin imports Before the Bell saves as cranial nerve attempts. Older synced attempts in the same Supabase project can also be loaded. Browser storage is origin-specific. A newly deployed site on another domain cannot read saves held only on the old domain. Clearing site data removes browser-only progress.

## Deploy to Vercel

1. Unzip the project into the root of a GitHub repository. Keep `package.json`, `api/`, and `supabase/` together. Commit `.env.example` but keep private environment files out of Git.
2. Import the repository into Vercel using the **Vite** preset. Set the build command to `npm run build`, install command to `npm ci`, output directory to `dist`, and use Node.js 22 or newer. The files in `api/` deploy as Node functions.
3. Deploy with the variables below, or leave all variables unset to run with local saves and the scripted patient. Plain `npm run dev` does not run Vercel Functions. To test configured AI and voice locally after linking a Vercel project, use `npx vercel dev`.

[Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) · [Vercel development command](https://vercel.com/docs/cli/dev)

## Enable cloud saves

1. In Supabase, apply the SQL migrations in `supabase/migrations/` in filename order. If you are using the same project that already ran Before the Bell's `20261129000000_practice_attempts.sql`, apply only the new `20261130000000_ai_quota.sql`.
2. Enable the Email provider and disable public signup for private play. Create the allowed user manually under **Authentication → Users**. If the dashboard requires a password, use a securely generated one.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` and redeploy. The publishable key is meant for the browser. Row-level security restricts attempts to their owner.

[Supabase password sign-in](https://supabase.com/docs/guides/auth/passwords)

## Enable OpenRouter and voice

Add these server-only variables to the same Vercel project and redeploy.

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Optional if `VITE_SUPABASE_URL` is set. Use the same Supabase project's URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | The server-only legacy Supabase `service_role` key. Used to validate Auth tokens and claim quotas. |
| `AI_ALLOWED_USER_IDS` | Comma-separated account UUIDs from Supabase Auth for the people permitted to use the billed routes. Required for either AI service. |
| `OPENROUTER_API_KEY` | A dedicated OpenRouter API key. Set a credit limit in OpenRouter if you want an account-level spend cap as well. |
| `OPENROUTER_HTTP_REFERER` | Optional deployment origin for app attribution. |
| `GEMINI_API_KEY` | A Google Gemini Developer API key for the project where eligible transcription usage is billed. |

Use separate server keys and never prefix them with `VITE_`. The private routes use the signed-in account and the allowlist. Once the included quota migration is active, the server permits 60 validated OpenRouter responses shared by the patient, tutor, and debrief, plus 30 transcription requests per allowed user per UTC day. OpenRouter failures do not consume the application quota. A fresh function instance may contact OpenRouter once before it learns that the database quota has already been reached. The two features can be enabled separately. The Google developer benefit applies on the associated Google billing account. OpenRouter has its own billing.

OpenRouter matches questions to authored responses using the current question, the previous topic, and the last simulated patient line. It can also select which scored skill to highlight in the debrief. The case defines the patient's facts, consent responses, exam observations, and scoring. The tutor uses station references and authored material. By default you request an AI debrief from the results sheet. Turn on **Review with AI after each station** under Settings to request it automatically on completion. The game delivers the score and local feedback first. When services are unavailable, patient and tutor responses use local scripts. Failed transcription leaves the text entry and suggested phrases available. The microphone captures up to 20 seconds per clip. The transcription appears as a draft for editing before sending. The app does not keep raw audio in its save data.

Test configured services with a dedicated account and synthetic input. Sign in, ask a mixed Indonesian/English question, record a short test utterance, and confirm that the reply stays in character. Start an attempt and reload. Try a second allowed browser with the same account to verify cloud saves. Test an unauthorized account to confirm that billed services remain locked. The source package does not contain live credentials.

[OpenRouter keys](https://openrouter.ai/docs/quickstart) · [Gemini transcription](https://aistudio.google.com/docs/transcribe) · [Google developer benefits](https://developers.google.com/profile/help/benefits)

## Maintain cases

Clinical station definitions live in `src/cases.js`, `src/neuro-cases.js`, `src/obgyn-cases.js`, `src/extra-cases.js`, and the cranial station data under `src/`. Encounter variations live in `src/variants.js`. The assessment rules are in `src/assessment.js`, the procedure rubric bridge in `src/procedures.js`, tactile controls in `src/procedures-games.js` and `src/procedures-game-stage.js`, and coach material in `src/coaching.js`. Keep case, action, and intent IDs stable so older attempts remain readable. Add new fictional patient facts as approved replies in each supported language. Keep exam results in the authored action data so the dialogue model cannot change what the player observes. Use the station's references when revising its practice checklist.

## Verification

Run `npm test` to check case rotations, bilingual paths, legacy save compatibility, prerequisite-based scoring, interactive workbenches, lab logic, circuit clocks, flash-drill scoring, and API fallback. Run `npm run build` to produce the deployable `dist/`. Vite places Three.js and the lab scenes in lazy chunks.

This is a teaching simulator. Use local policy, manufacturer instructions, and supervised clinical assessment for real examinations. The [curriculum source map](geekymedics/curriculum.md) shows where all 23 transcripts inform the stations and labs. [ART.md](ART.md) documents the artwork and model assets.
