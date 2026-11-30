# Ruang Periksa

Ruang Periksa is a browser-based clinical skills game. Open a case at the nurses' station, talk with the fictional patient, perform the requested exam and review the completed steps. Use Latihan for practice at your own pace or Simulasi OSCE for a seven-minute attempt. The practice checklist is based on the references displayed in each station.

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. The game and browser autosave work without accounts or API keys. Suggested questions and scripted patient replies are available in this mode. Audio transcription and AI-assisted interpretation need the hosted functions and configuration below.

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

## Enable patient chat and voice

Add these server-only variables to the same Vercel project and redeploy.

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Optional if `VITE_SUPABASE_URL` is set. Use the same Supabase project's URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | The server-only legacy Supabase `service_role` key. Used to validate Auth tokens and claim quotas. |
| `AI_ALLOWED_USER_IDS` | Comma-separated account UUIDs from Supabase Auth for the people permitted to use the billed routes. Required for either AI service. |
| `OPENROUTER_API_KEY` | A dedicated OpenRouter API key. Set a credit limit in OpenRouter if you want an account-level spend cap as well. |
| `OPENROUTER_HTTP_REFERER` | Optional deployment origin for app attribution. |
| `GEMINI_API_KEY` | A Google Gemini Developer API key for the project where eligible transcription usage is billed. |

Use separate server keys and never prefix them with `VITE_`. The private routes use the signed-in account and the allowlist. Once the included quota migration is active, the server permits 60 patient requests and 30 transcription requests per allowed user per UTC day. The two features can be enabled separately. The Google developer benefit applies on the associated Google billing account. OpenRouter has its own billing.

OpenRouter interprets the player's typed or transcribed question. The case defines the patient's facts, consent responses, exam observations, and scoring. Scripted replies handle unavailable services. The microphone captures up to 20 seconds per clip. The transcription appears as a draft for editing before sending. The app does not keep raw audio in its save data.

Test configured services with a dedicated account and synthetic input. Sign in, ask a mixed Indonesian/English question, record a short test utterance, and confirm that the reply stays in character. Start an attempt and reload. Try a second allowed browser with the same account to verify cloud saves. Test an unauthorized account to confirm that billed services remain locked. The source package does not contain live credentials.

[OpenRouter keys](https://openrouter.ai/docs/quickstart) · [Gemini transcription](https://aistudio.google.com/docs/transcribe) · [Google developer benefits](https://developers.google.com/profile/help/benefits)

## Maintain cases

Clinical station definitions live in `src/cases.js`, `src/extra-cases.js`, and the cranial station data under `src/`. Keep case, action, and intent IDs stable so older attempts remain readable. Add new fictional patient facts as approved replies in each supported language. Keep exam results in the authored action data so the dialogue model cannot change what the player observes. Use the station's references when revising its practice checklist.

## Release scope

The timed OSCE includes two neurological encounters. The implant, IUD and APN entries are guided preparation and sequencing rehearsals for a skills lab. They use public references and course notes where available. Amy’s faculty-specific technique and scoring have not been verified. See [ART.md](ART.md) for artwork and interactive UI sources.

Run `npm test` for patient routing, request permissions, microphone handling, and the Gemini request contract. Hosted Supabase, Gemini and OpenRouter checks require credentials and are separate from tests with synthetic requests.
