# Integration verification • 22 December 2026

|Integration|Status|Observed evidence|
|---|---|---|
|MongoDB|VERIFIED locally|Isolated databases with local mongod 9.0.9. Session and readiness recovery tested. Production URI and restore untested.|
|MiniLM|VERIFIED locally|384 normalized dimensions, local inference, ranked Aisha first for the Urdu Tajweed query. Missing model produced controlled 503 and retry succeeded.|
|Noor|VERIFIED locally|With Ollama absent, the trial cost response exactly matched the stored article body and source “Free trials and fees”.|
|SMTP|PARTIALLY VERIFIED|[17 real local SMTP receipts](EMAIL-TEST-REPORT.md). External sender NOT CONFIGURED.|
|Docker services|VERIFIED at inspection|Six running containers. PostgreSQL and Redis healthy. Local ports 3001 Chatwoot, 3002 WAHA and 5678 n8n.|
|Direct WAHA|VERIFIED|Default WEBJS session WORKING, session HTTP 200, direct send HTTP 201. Initial ack 0 was inconclusive. The authorized recipient subsequently confirmed receipt.|
|n8n service|VERIFIED locally|Credential creation and readback, publication, persisted execution and successful inbound webhook authentication. Browser credential dialog remains untested.|
|Booking through n8n|VERIFIED for the isolated live test|Execution 4 succeeded and the recipient confirmed the 20:25 PKT notice.|
|Chatwoot|VERIFIED local widget|Local Rails and SDK returned 200 after a cold-start timeout. One confirmed administrator, matching website inbox token and one inbox member. Playwright opened Talk to support through Noor. SDK and iframe document HTTP 200, visible 400 × 564 iframe, open state true.|
|Chatwoot agent conversation|PARTIALLY VERIFIED|One authorized visitor message was saved. Visitor receipt of an agent reply is pending. See [live check](verification/CHATWOOT.md).|
|Ollama and Twilio|NOT CONFIGURED|Deliberately excluded. No installation, generation or SMS test.|

## Original booking timeline

1. Sabaq created an isolated trial (HTTP 201), persisted one lesson and queued two jobs. The authorized adult job remained queued after attempt one. The other job recorded no consent. The local webhook rejected both missing and configured authentication with HTTP 403.
2. After the reported credential update, one fresh isolated trial again returned 201, with one saved lesson and two jobs. The authorized job remained queued after one attempt. The tutor had no consent. No live job was left running in the temporary fixture.
3. The inspected Docker database showed the active version published, zero recorded executions and both Header Auth update timestamps still on 21 December. Only the direct WAHA send was evidenced. The retry did not capture its own HTTP code. Check the selected credential and instance before another attempt. Delivery was blocked at this stage. No customer records were used.

## SQLite repair and authorized retest

A consistent private backup of the n8n volume, encryption configuration and Compose definition passed integrity verification. The initial database had one workflow, two credentials and no executions. SQLite used WAL, with one mounted container and ample disk. Logs showed writer acquisition timeouts in publication polling and database ping failures. The Docker VM had about 2 GiB of memory and exhausted nearly all swap. The exact transaction holding the lock was not identified.

Compose now serializes publication work, polls every 30 seconds, allows more time for database acquisition and pings, and bounds V8 memory. Both Chatwoot processes were temporarily stopped and restored. The n8n CLI saved a dedicated Booking notice credential. Private readback matched the configured header and secret. Both previous encrypted credentials were unchanged. Publication retained the previous version and the same workflow ID. The publication outbox completed. Two live write probes on the new credential rolled back in 34 and 23 ms with all six services running.

One authorized isolated booking returned HTTP 201 and created two jobs. One was skipped for lack of consent. The other reached n8n and received HTTP 500. The persisted execution identified an empty HTTP destination allowlist on the WAHA node. No send was recorded. The original HTTP 403 no longer occurred. Avoid retries without fresh consent. Monitor swap and write latency under sustained load.

## Follow-up with the dedicated WAHA credential

n8n saved a separate outbound credential restricted to the internal hostname waha. The original credential remained unchanged. The published workflow retained its ID, version history and connections. From n8n the internal session endpoint returned 200 and WORKING. The rule allowed the send endpoint and rejected an unrelated host.

One newly authorized isolated booking returned HTTP 201 and created two jobs. One lacked consent. The authorized notification reached the test phone, confirmed by the recipient. WAHA logged a connection abort after 6,557 ms and n8n returned HTTP 500. The isolated queue was closed without retries. No SMS or email was sent.

The WAHA timeout was increased from 6.5 to 60 seconds and Sabaq now allows 90 seconds. An ambiguous HTTP 500, timeout or malformed response requires manual delivery review. Only connection refusal and HTTP 503 still retry automatically. Both workflow tests passed with a local stub, including no second send after HTTP 500. On 22 December at 20:21 PKT a newly authorized, isolated trial returned HTTP 201. Sabaq recorded one accepted attempt and one recipient skipped for lack of consent. The webhook returned HTTP 200. Execution 3 succeeded with all three nodes running once. WAHA logged a single completed sendText response (HTTP 201, 3,182 ms) and returned a message ID with initial acknowledgement 0. A read-only lookup of that exact message returned HTTP 200 and acknowledgement 2 (DEVICE). The recipient reported that the notice had not appeared yet. Human confirmation remains pending. Chatwoot Rails and Sidekiq were running and the home page and widget SDK returned 200. No SMS, email or retry was issued.

## Confirmed end-to-end delivery on 22 December 2026

At 20:25 PKT, Sabaq saved one isolated Tajweed trial (HTTP 201). The authorized job was accepted in one attempt (webhook HTTP 200). The other job was skipped for lack of consent. Execution 4 completed all three nodes once. WAHA logged one completed sendText request (HTTP 201, 3,867 ms). A lookup of the same message returned ACK 2 (DEVICE). The recipient explicitly confirmed receipt of the 20:25 notice separately from the earlier test. No SMS, email or retry occurred.

After the last restart all three publication jobs were complete. With all six services running, the editor, readiness, Chatwoot home and SDK returned HTTP 200. WAHA reported WORKING with its original start time. The live credential write probe rolled back in 55 ms. Sidekiq registered a fresh Redis heartbeat. Volume names matched the checkpoint. No SQLite lock or ping errors appeared during the final startup observation. An earlier ping failure was present in the previous run.

The local VM reported 1.92 GiB usable memory and 1 GiB swap, at times almost entirely consumed. Compose reduces peak worker concurrency. Global Docker resources were left unchanged to keep WAHA running. See the [resource checks](INTEGRATIONS.md). Sustained-load reliability remains unverified.

The automated webhook test uses a local HTTP stub with 503 then 200. It verifies consent, header, retry and exclusion of the learner name. The repository workflow has a structural WAHA error branch to SMS. The observed local three-node workflow lacks that branch. Neither check establishes real fallback delivery. No SMS was sent.

[Manual procedures](MANUAL-SETUP-REQUIRED.md) • [Local test evidence](FINAL-TEST-RESULTS.md)
