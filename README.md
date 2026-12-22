# Sabaq · Quran Tutor Match

A MERN semester project for online Quran trials. Six fictional teachers and three one-click roles make the core flow demonstrable on one laptop. Start the local app before setting up external services.

## Start on Windows

1. Extract the **whole** ZIP. Open the Sabaq folder, which contains package.json. Use Node 22.12+ or Node 24 with npm. Start MongoDB Server from Windows Services. Compass alone cannot run the database.
2. Double-click **START-WINDOWS.cmd**, or open a VS Code terminal in that folder and run the following commands. The first install needs internet. npm.cmd works in PowerShell even if npm.ps1 is blocked.

```powershell
npm.cmd ci
npm.cmd start
```

3. Open **http://localhost:3000**. Keep the terminal running. Choose **Log in** and try **Parent**, **Tutor** or **Admin**. Stop with Ctrl+C. Use only invented data in demo mode. Anyone with local access can enter the demo accounts.
4. If MongoDB is unavailable, run **npm.cmd run demo** instead of npm start. This starts a separate MongoDB process on a random port, downloading its binary on first use. It keeps its own records under .local-demo. Use the same start method each time to retain your records.

For development, run **npm run dev** with the installed MongoDB service. It serves React and the API together on port 3000 with hot reload. After editing the frontend, run **npm run build** before using npm start again. The ZIP includes a compiled dist folder. The default URI is mongodb://127.0.0.1:27017/sabaq_local. No environment file is needed for the default. Change PORT in .env if occupied. Keep this demo bound to localhost.

## What to show

Open docs/LAB-DEMO.md for a walkthrough and viva prompts. Open docs/INTEGRATIONS.md for Docker, Chatwoot, n8n, WAHA, SMS fallback and optional generative answers. Design decisions are in DESIGN.md, the initial concept in docs/concept.png and theme tokens in src/theme.css.

| Area | Pages |
| --- | --- |
| Public · 8 | Home, courses, tutor directory, profile, booking, AI Match, teach, login/signup |
| Learner · 3 | Overview with children, classes, progress |
| Tutor · 3 | Overview, schedule, students |
| Admin · 3 | Overview, people, automation with knowledge base |
| Shared · 2 | Messages and settings |
| Design · 1 | Interactive theme switcher and component examples at /design |

## Verification

Run from the project root. Automated tests start isolated databases without touching the demo records. First use needs network access to download MongoDB 7.0.14 and Chromium.

```sh
npm test
npx playwright install chromium
npm run test:ui
```

Tests cover roles, registration, approval, vector search, knowledge retrieval, duplicate slot races, invalid times, rescheduling, cancellation, consent, reviews, reminder deduplication and a local webhook failure followed by a retry. The browser test builds the app and exercises all page types, mobile navigation, messages, booking and the assistant. Run through the live provider steps separately before presenting any real delivery claims.

## Architecture

- React, Vite, local fonts and Lucide icons. The browser always calls same-origin /api. No externally hosted fonts or tutor images are needed.
- Express 5, Zod validation, Helmet, rate limits, bcrypt password hashes and random database-backed HTTP-only cookie sessions. The server enforces role and ownership checks. Times are stored in UTC, displayed in Pakistan time, and drawn from two weeks of weekly availability at least 15 minutes ahead. A trial lasts 30 minutes. Active slots are unique per tutor and adult account.
- Mongoose models store users, sessions, lessons, messages, knowledge articles and notification jobs. Messages refresh every five seconds. Only linked adult accounts can send messages. Paid lessons and meeting links are arranged directly after booking. No payment collection, built-in video classroom or automated credential verification.
- The bundled quantized MiniLM model produces 384-dimensional vectors locally. The server ranks tutor biographies, languages, subjects and review text by cosine similarity with preference bonuses. Direct search ranks candidates. Form filters apply hard constraints. The model is oriented toward English input.
- Noor retrieves the nearest relevant help article and cites the title. It can show open slots and accept a booking through the same validated confirmation form. Default answers quote the stored passage. Set up Ollama for retrieval-augmented generation. The assistant cannot change a booking through generated text.
- The booking workflow automatically selects a preparation tip from a curated set using semantic similarity. Notification jobs respect opt-in, expire obsolete events and trigger reminders in the final hour. The worker polls every 30 seconds while the server runs. Failed delivery attempts back off up to three attempts. Provider acceptance does not prove receipt.

## Limits before accepting real clients

The local build was tested on Linux with Node 24, MongoDB 7 and headless Chromium. Windows, live chat providers and Docker services require checks on the target computer. Sample accounts, tutor profiles, images, reviews and feedback cannot establish customer demand. Use a clean database for live data. Keep credentials and backups private. Use HTTPS and secure cookies. Add monitored production hosting, account recovery, verified contact details, privacy and child safeguarding procedures, formal tutor checks, reporting and moderation before public launch. A small catalogue is assumed. For large deployments use a vector index, pagination, queue monitoring, transaction-backed job creation and provider idempotency. A network failure after provider acceptance may create duplicate notices.

## Attribution

The unchanged model files in models/mini are from https://huggingface.co/Xenova/all-MiniLM-L6-v2 based on sentence-transformers/all-MiniLM-L6-v2. See models/LICENSE.txt. Font licenses are in docs/licenses. The concept, Quran illustration and fictional portraits were generated in ChatGPT. Review the Arabic cover artwork with a qualified reader before public use. The decorative book is a rendered cutout animated with CSS perspective and pointer movement. The course covers use CSS 3D transforms. There is no WebGL dependency.
