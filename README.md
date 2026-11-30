# Ruang Periksa

Ruang Periksa is a bilingual clinical skills game. Click the folder on the nurses’ desk to choose a station or open the shift journal to revisit old runs. Each station places the patient beside a tabbed clinical dossier. Open Findings, History, or Checklist to see the current record. The procedure bench contains the lab steps and its stage button takes you directly to the controls.

## Update an existing copy

Extract the ZIP directly into the existing repository root and replace matching files. `package.json`, `index.html`, `api/`, and `src/` should sit at the same level they did before. The archive excludes Git metadata, deployment settings, private environment files, dependencies and build output. Check the changed files, then commit and push as usual.

Version 4 uses the same local save keys and database schema as versions 2 and 3. Existing completed attempts keep their previous scoring rules. Keep the Vercel domain and Supabase project the same to continue using those saves. A project that already deployed both included SQL migrations needs no new migration for this update.

## Play modes

- **Latihan / Practice** is untimed. Open the checklist to track actions. Use the tutor to ask about the station or request a worked example.
- **OSCE 7 menit** finishes with a practice score and a checklist. The checklist starts hidden and remains available through its toggle.
- **Lomba 14 menit / 14-minute competition** keeps a separate findings report. The score covers recorded actions. The report stays available for reflection.
- **Implant, IUD and APN** use a procedure workbench. Drag tools to their destination, or select a tool then activate a destination by click or keyboard. Tap an item already in the tray to return it before confirming the setup. Respond to scenario cues and clinical decisions. The workbench assesses simulation decisions and workflow on a manikin.

The shift journal records the mode, score, and whether the checklist was opened in a timed attempt. A scored review links to the action record. Use **Perlu dilatih / Needs practice** to retry a specific criterion. Cases rotate across twelve authored encounters and eight patient characters. Replay this case uses the same chart.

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
3. Configure custom SMTP to send to external recipients. In the **Magic Link** email template, include `{{ .Token }}` so the app can accept the emailed code.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` and redeploy. The publishable key is meant for the browser. Row-level security restricts attempts to their owner.

[Supabase email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless) · [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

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

Use separate server keys and never prefix them with `VITE_`. The private routes use the signed-in account and the allowlist. Once the included quota migration is active, the server permits 60 OpenRouter requests shared by the patient, tutor, and debrief, plus 30 transcription requests per allowed user per UTC day. The two features can be enabled separately. The Google developer benefit applies on the associated Google billing account. OpenRouter has its own billing.

OpenRouter matches questions to authored responses and can select which scored skill to highlight in the debrief. The case defines the patient's facts, consent responses, exam observations, and scoring. The tutor uses station references and authored material. By default you request an AI debrief from the results sheet. Turn on **Review with AI after each station** under Settings to request it automatically on completion. The game delivers the score and local feedback first. When services are unavailable, it falls back to local patient and tutor responses. The microphone captures up to 20 seconds per clip. The transcription appears as a draft for editing before sending. The app does not keep raw audio in its save data.

Test configured services with a dedicated account and synthetic input. Sign in, ask a mixed Indonesian/English question, record a short test utterance, and confirm that the reply stays in character. Start an attempt and reload. Try a second allowed browser with the same account to verify cloud saves. Test an unauthorized account to confirm that billed services remain locked. The source package does not contain live credentials.

[OpenRouter keys](https://openrouter.ai/docs/quickstart) · [Gemini transcription](https://aistudio.google.com/docs/transcribe) · [Google developer benefits](https://developers.google.com/profile/help/benefits)

## Maintain cases

Clinical station definitions live in `src/cases.js`, `src/extra-cases.js`, and the cranial station data under `src/`. Encounter variations live in `src/variants.js`. The assessment rules are in `src/assessment.js`, procedure activities in `src/procedures.js`, and coach material in `src/coaching.js`. Keep case, action, and intent IDs stable so older attempts remain readable. Add new fictional patient facts as approved replies in each supported language. Keep exam results in the authored action data so the dialogue model cannot change what the player observes. Use the station's references when revising its practice checklist.

## Release scope

The timed stations cover motor and reflex examination and cranial nerve examination. Implant, IUD and APN cover simulation workflow, communication and decisions in a skills lab. The linked references inform the content. Faculty-specific steps, examiner scoring and hands-on technique require the campus rubric and supervised practice. See [ART.md](ART.md) for artwork and interactive UI sources.

Run `npm test` for scoring, case rotation, workbench decisions, patient and tutor routing, request permissions, microphone handling, and the Gemini request contract. Hosted Supabase, Gemini and OpenRouter checks require credentials and are separate from tests with synthetic requests.
