# Transactional email • 22 December 2026

**VERIFIED locally** with Nodemailer and a loopback SMTP server. **NOT CONFIGURED** for external SMTP. **BLOCKED** for Gmail receipt, deliverability, spam placement and rendering in real clients. An authorized recipient was provided. There was no sending provider, so no external email was sent. No production users or records were involved.

The isolated test in [email.test.js](../tests/email.test.js) starts live-mode application code against temporary MongoDB. The mailbox records actual SMTP envelope recipients and MIME data in memory. All recipients use example.test. See [test output](verification/final-0.txt).

|Event|Messages received|Evidence|
|---|---:|---|
|Welcome|2|Parent and teacher registrations|
|Verification|2|Registration links|
|Verification resend|1|Expired first link rejected, replacement accepted once, replay rejected|
|Password reset|1|Reset accepted once, replay rejected, old session denied and new login succeeded|
|Password change|1|Confirmation following reset|
|Free trial|1|Parent confirmation|
|Tutor booking|1|Separate teacher subject and recipient|
|Reschedule|2|Both participants|
|Cancellation|2|Both participants|
|Upcoming reminder|1|Only the opted-in account received mail across two worker ticks|
|Tutor submission|1|Registration with teacher profile|
|Application status|1|Review changed listing to rejected|
|Support acknowledgement|1|Support API created a ticket|

**17 messages received.** The test checks subject counts, the allowed recipients, sender, text and HTML parts, application links, omission of test passwords and seven PKT notices. A simulated SMTP 451 deferred one delivery. The next attempt succeeded. Enqueuing the same booking revision twice produced one message per recipient. Booking events here use a synthetic lesson and the real queue. Booking HTTP transitions are covered separately.

The worker stores a hash for each single-use link. Verification lasts 24 hours and reset lasts 30 minutes. The token travels in the URL fragment. Expiry was forced for verification only. Verification records ownership separately from tutor certificate approval. It does not gate existing sign-in. Demo mode disables mail. Unconfigured events are not backfilled. Support acknowledgements go to the submitted address, so enable abuse monitoring before accepting public requests.

Provider acceptance, delivery and reading are distinct. Review uncertain outcomes with the provider before retrying. See [setup](MANUAL-SETUP-REQUIRED.md).
