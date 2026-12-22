# Sabaq · Quran Tutor Match

Sabaq is a MERN application for finding a Quran teacher and arranging a free online trial. Parents manage learner profiles and communication. Teachers set weekly availability. Administrators review applications, support requests and feedback.

[Printable viva notes](docs/VIVA.pdf) · [Text version](docs/VIVA.md) · [Lab walkthrough](docs/LAB-DEMO.md) · [Integration setup](docs/INTEGRATIONS.md)

## Run on Windows

Use Node.js 22.12+ or 24 with npm. Run commands from the folder containing `package.json`. Keep `models/mini` and `public` with the project. On a clean checkout, install dependencies and build the frontend.

```powershell
npm.cmd ci
npm.cmd run build
```

**For a local lab demo** run `npm.cmd run demo`. It starts a separate MongoDB process on a random port and keeps records under `.local-demo`. The first run can download a MongoDB binary. Open [localhost:3000](http://localhost:3000), choose **Log in** and select Parent, Tutor or Admin. Use fictional data only. Anyone with access to demo mode can use these accounts. Stop with Ctrl+C.

**For your configured MongoDB instance** run `npm.cmd start` or double-click `START-WINDOWS.cmd`. Start the database service first. MongoDB Compass is a client. With no database URI or mode override, local development uses `mongodb://127.0.0.1:27017/sabaq_local` and demo data. A configured URI normally selects live mode. Keep live and demo records separate.

**For development** run `npm.cmd run dev` with MongoDB available. Express and Vite share one port. Rebuild after changes before using `npm.cmd start`. The Windows launcher builds only when the compiled entry point is missing.

## Present the project

1. On Home, try the intro, switch books using arrows or a swipe, and open a course. Compare teacher profiles and try AI Match. Use **Help** for three captioned recordings made with Playwright.
2. Sign in as Parent. Choose Amina’s adult profile for a trial with a demo teacher. Times use Pakistan time. One learner may have one trial with each teacher across all courses. Cancelling releases the trial. For repeat demonstrations use another teacher or cancel a future booking.
3. Use **My classes** and **Messages** to coordinate a lesson. Tutor demo opens Aisha’s account. Meeting links and paid lessons are arranged directly.
4. For screening, register a new teacher with a phone number, upload a harmless test document in the isolated demo and select weekly times. Check the score and reasons on Overview. Admin → People shows the threshold, score history and manual decisions. Keep training documents unverified. Demo profiles are adult-only.
5. Submit feedback and a support request. Admin → Inbox handles both. Public feedback requires approval and explicit consent. Saving an edit removes publication until reviewed again. The contact form works without Chatwoot. Reply by email opens the admin’s email client.
6. Settings include profile details, notification consent, password changes and browser-local appearance options. Shared demo passwords are fixed. Changing a real password expires other sessions.

## Teacher screening

The server checks the profile, phone, weekly schedule, public text and certificate. Certificates are private MongoDB data. The owner and administrators can download them. PDF, JPEG, PNG and WebP files are parsed server-side with a 5 MiB limit. Image decoding has a 24 megapixel limit.

| Category | Points | Rule |
| --- | ---: | --- |
| Credentials | 30 | 20 for an uploaded certificate and 10 for qualifications |
| Experience | 20 | Four points per year up to five years |
| Teaching relevance | 25 | Local MiniLM similarity to a teaching description, scaled to full credit at 0.65 |
| Complete profile | 15 | Required profile fields present |
| Availability | 10 | At least one day and start time |

The default threshold is 75. All mandatory requirements must pass. A lower score or missing requirement sends the application to Pending. Threshold changes apply to subsequent screenings. An admin can override the score for adults. Only an admin who downloads the current certificate and confirms review can verify a teacher for children. The server checks learner type on booking and rescheduling. File parsing cannot establish authenticity. Human review remains essential.

The optional `npm.cmd run seed:teachers` command adds four fictional profiles to a configured live database for demonstrations. It writes to that database, so use it only where fictional listings are intended. Repeated runs leave the same four records. They are labelled Demo profile and have no phone, password or sample flag. They cannot teach real lessons. The ordinary demo already contains six fictional teachers.

## Code map

| Location | Responsibility |
| --- | --- |
| `src/main.jsx`, `src/lib.jsx` | Routing, account context, API calls and reusable UI |
| `src/Public.jsx`, `Explore.jsx`, `Discovery.jsx`, `Booking.jsx` | Courses, teacher discovery, matching, profiles and bookings |
| `src/Intro.jsx`, `Motion.jsx`, `theme.css` | Lazy-loaded GSAP intro, motion preferences and design tokens |
| `src/Account.jsx`, `Lessons.jsx`, `Screening.jsx`, `Inbox.jsx` | Role-specific dashboards and application review |
| `server/app.js`, `data.js` | Express middleware, cookie sessions, Mongoose schemas and database indexes |
| `server/lessons.js`, `admin.js`, `community.js` | Lesson and message permissions, moderation and support |
| `server/intelligence.js`, `screening.js` | Local embeddings, Noor, file validation and scoring |
| `server/jobs.js`, `workflows/Sabaq-notifications.json` | Notification queue and n8n workflow |

MiniLM creates 384-dimensional embeddings locally. Search ranks by meaning and explicit preferences. Filters narrow results. Noor handles known intents and retrieves help articles. Ollama is optional. The background worker checks consent and lesson revisions before sending opted-in live notifications to n8n. WhatsApp uses WAHA with an SMS fallback. Demo mode skips external phone delivery. An accepted webhook does not prove receipt.

## Verification

Tests start isolated MongoDB instances. First use may require downloads for MongoDB 7.0.14 and Chromium. With compatible local binaries, you can instead set `MONGOMS_SYSTEM_BINARY` and `TEST_CHROME` to their executable paths for the current shell.

```powershell
npx.cmd playwright install chromium
npm.cmd test
npm.cmd run build
npm.cmd run test:ui
```

The UI command rebuilds, runs Playwright flows, then runs keyboard, layout, retry, double-submit and axe-core checks. It writes screenshots to `docs/`. The layout checks cover 390, 768, 925, 1024 and 1366 pixels. Automated scans cover selected states and cannot certify accessibility. To regenerate the Help files, install Playwright’s FFmpeg with `npx.cmd playwright install ffmpeg`, run `npm.cmd run record:help` and rebuild. The included videos play without installing a recorder.

## Limits before public use

Keep secrets and private files out of source control. Use HTTPS, secure cookies, private backups, proper verification procedures and child safeguarding policies. Review retention, file scanning, abuse handling, account recovery and contact validation before accepting real applicants. Contact detection and religious-question routing are heuristic. Test Chatwoot, Ollama and real message delivery separately using consented test accounts. A failed response after provider acceptance may cause duplicate sends. The current directory is designed for a small catalogue.

## Attribution

Designed in ChatGPT Work Mode.

The local model is [Xenova/all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2), based on sentence-transformers/all-MiniLM-L6-v2. See `models/LICENSE.txt` and `docs/licenses`. ChatGPT generated the concept, Quran illustration and fictional teacher artwork. Have a qualified reader review Arabic artwork before public release.

## Submission checks

See the [readiness report](docs/FINAL-PRODUCTION-READINESS-REPORT.md), [test evidence](docs/FINAL-TEST-RESULTS.md) and [private service setup](docs/MANUAL-SETUP-REQUIRED.md). Transactional mail requires live mode, SMTP_HOST, MAIL_FROM and APP_URL. Configure authenticated SMTP before use. Demo mode never sends email. After building, run `node tests/email-browser.js` for the isolated browser and mailbox journey.
