# Sabaq submission review • 22 December 2026

**Local demonstration available. Full acceptance and public production release remain blocked.** The core MERN flows run in isolation. The recipient confirmed the latest WhatsApp booking notice (execution 4). Live email lacks a sender, agent replies remain untested and the dependency audit still includes critical findings. No deployment, paid activation or customer messaging was performed.

## Starting point

The [baseline](verification/BASELINE.md) passed all 25 tests, build and browser checks. Existing capabilities included role-based sessions, matching, booking conflicts, messaging, screening, support, offline article retrieval and the phone job queue. A local pre-change checkpoint named Sabaq-checkpoint-20261222-165107.zip was saved in Windows Temp before edits. It preserves uncommitted source and excludes credentials and ignored data.

## Changes and verification

|Finding|Action and result|
|---|---|
|Two composite portrait sheets|Replaced displayed portraits with [six local WebP crops](verification/PORTRAITS.md), fictional labels, lazy loading and initials. Browser image failure check passed.|
|No outbound email implementation|Added Nodemailer, durable mail jobs, templates, account verification, resend, recovery, optional reminders and admin status. [17 local receipts](EMAIL-TEST-REPORT.md) and browser links passed.|
|Service interruption and model startup risk|Added readiness reporting, controlled database errors and recoverable model initialization. Disconnect, model retry and browser recovery tests passed.|
|Live webhook rejected authorization|Added a specific Header Auth diagnostic for 401 and 403. Booking notice authentication now passes. A dedicated internal credential enabled confirmed phone delivery. Execution 4 succeeded after the timeout change and the recipient confirmed receipt. The isolated retry stub passed.|
|Seed command hung after inserting profiles during regression|The child wrote four records but failed to exit, reproduced with a 20-second timeout. Limited automatic collection and index work to explicit user index creation for the seed. Two runs completed with the same four records.|
|Dependency findings|Updated Playwright and tar within compatible ranges and aligned MongoDB driver resolution at 6.22.0. Audit moved from seven affected packages to six. No forced major upgrades.|

## Security and release decision

Reviewed bcrypt password handling, hashed sessions, HTTP-only SameSite cookies, production Secure flag, mutation origin checks, validation, role middleware, private certificate access, throttling, uniqueness constraints, provider retries and production startup guards. Production startup rejects demo mode and missing MongoDB configuration. Activation requires a separate deployment check. Verification of email ownership is optional and distinct from tutor approval.

Remaining critical audit entries are mongodb, mongoose and mongodb-memory-server-core. High entries are sharp, @huggingface/transformers and tar. Counts include transitive and test dependencies. The audit does not establish runtime exploitability. Review supported upgrades and rerun regression and clean installation checks. No security certification or regulatory compliance conclusion is implied.

The [final test matrix](FINAL-TEST-RESULTS.md) lists coverage gaps. Follow the [integration evidence](INTEGRATION-VERIFICATION-REPORT.md) and [setup checklist](MANUAL-SETUP-REQUIRED.md) before launch. Verify an external inbox and agent reply, address dependencies, test HTTPS and proxy behavior, configure monitoring and demonstrate backup recovery. Ollama and Twilio are outside submission scope.
