# Final test results • 22 December 2026

Tests used isolated MongoDB databases on Windows, the installed MongoDB 9.0.9 executable in place of the fixture default 7.0.14 and installed Chrome. No production database operations. [Baseline](verification/BASELINE.md) recorded 25 passes, a successful build and both browser suites before edits.

|Command or check|Result|Evidence|
|---|---|---|
|npm test|VERIFIED, 27 passed, zero failed, zero skipped|[Node results](verification/final-0.txt)|
|npm run build|VERIFIED, exit 0|[Vite output](verification/final-1.txt)|
|npm run test:ui|VERIFIED, browser and quality checks passed|[Playwright and axe](verification/final-2.txt)|
|node tests/email-browser.js|VERIFIED, exit 0|[Mailbox and recovery run](verification/email-browser.md)|
|npm ci --offline --no-fund --no-audit|VERIFIED, clean install and module imports|[Upgrade checks](verification/DEPENDENCIES.md)|
|npm audit|VERIFIED, zero reported vulnerabilities|[Advisory details](verification/audit.json)|
|Live providers|PARTIALLY VERIFIED|[Integration results](INTEGRATION-VERIFICATION-REPORT.md)|

## Coverage

- Parent journeys covered registration, local mailbox verification, learner creation, login after recovery, search and AI Match, bookmark persistence across reload, booking, messaging, reschedule and cancellation. Separate test accounts cover different segments. The worker tests cover notifications. Learner editing and removal are absent from the existing interface. The add-only rule was preserved.
- Tutor checks covered a new application, certificate submission, availability, screening and demo tutor messages and schedule. API tests cover approval and login, malformed files, private access, manual holds and child booking restrictions.
- Admin checks covered people, course fit, queues, inbox and moderation. API checks include review and certificate permissions. A complete human review and external mail client reply were not exercised. The [Chatwoot visitor test](verification/CHATWOOT.md) used the actual local service.
- Failure checks included competing bookings, stale changes, duplicate jobs, local webhook 503, SMTP 451, missing local model, MongoDB disconnect and reconnect, a failed browser request followed by a delayed retry, HTTP listener restart, 20-second timeout and image fallback. The listener restart retained the process. Full host restart, restore, sustained load and exhaustive repeated-click checks remain NOT TESTED.
- Playwright checked horizontal overflow at 390, 768, 925, 1024 and 1366 pixels. The quality log lists axe scans by page, role and theme. Empty lists mean no findings from the configured checks. These runs do not certify accessibility or cover every screen reader and device.

## Reproduction

Install locked packages and the Playwright Chromium binary or point TEST_CHROME to Chrome. Set MONGOMS_SYSTEM_BINARY to a local mongod executable if needed. Run the commands in the table from the repository root. Set SABAQ_SCREENSHOTS to an alternate output directory to avoid replacing the submitted screenshots. The last browser journey requires the Vite build. It uses a local SMTP listener and disposable database. No phone or live mail credentials are needed.

## Screenshots

[Desktop](verification/final-desktop.png) · [Mobile](verification/final-mobile.png) · [Teacher photographs](verification/PORTRAITS.md) · [Screening](verification/phase3-screening-mobile.png) · [Support](verification/phase4-support.png)
