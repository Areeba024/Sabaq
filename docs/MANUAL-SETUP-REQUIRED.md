# Before enabling external services

## Email

1. Obtain SMTP access for an authorized sender. Use a separate staging database and a provider sandbox or recipient allowlist restricted to the approved test inbox. Disable all other deliveries.
2. Set SMTP_HOST, SMTP_PORT (587 with STARTTLS or 465 with TLS), SMTP_USER, SMTP_PASS, MAIL_FROM (a bare verified address) and APP_URL (the HTTPS origin without a path) privately. Local development may use http://localhost:3000. Start with DEMO_MODE=false. Restart the Node process. Keep credentials out of Git, screenshots and chat.
3. Register a test account and check actual receipt, sender, links, expiry, replay and spam. Test both booking roles with provider routing restricted to the approved inbox. Inspect the Mail collection for queued, accepted, expired, failed and uncertain outcomes. Verify domain SPF, DKIM and DMARC with the provider before public use.

## WhatsApp and n8n

Open [local n8n](http://localhost:5678) on the Docker host. Check the active workflow with production path sabaq-notice. Booking notice now uses a dedicated Header Auth credential matching x-sabaq-key and N8N_SECRET. The outbound HTTP node now uses a separate credential limited to the internal hostname waha. Phone delivery was confirmed. Do not replay the received notice. Keep the WAHA credential separate. Publish and confirm the production webhook URL matches N8N_URL. Restart Sabaq if its own configuration changed. Never disable authentication. Check execution history and the recipient before retrying to avoid duplicates. Use a fresh isolated booking with explicit consent and no SMS path. Confirm receipt on the device. Never replay old customer jobs as tests.

## Chatwoot

See the [local verification record](verification/CHATWOOT.md). Repeat this check in staging with authorization before launch. Sign in to [local Chatwoot](http://localhost:3001) as the authorized agent. Check website inbox membership and allowed origin. With an isolated test visitor, open Ask Noor → Talk to support, send a test conversation and reply as the agent. Confirm receipt in both views and check offline handling. Use the website widget token only in the browser. Keep private API keys on the server.

## Hosting

- Provide an isolated staging environment first. Set NODE_ENV=production, DEMO_MODE=false, COOKIE_SECURE=true, APP_URL and a private authenticated MONGODB_URI. Use a separate empty database without demo users. Provision ADMIN_EMAIL and a unique ADMIN_PASSWORD of at least 12 characters privately for initial setup. Rotate credentials and review access.
- Install locked dependencies with npm ci, include the local models directory, run npm run build and npm start. Keep the default loopback listener behind an HTTPS reverse proxy. Set HOST and PORT only as required by the private hosting network. Preserve the original Host header and same-origin /api paths. Verify proxy rate limits and secure cookies. Configure DNS, TLS renewal and redirects.
- Keep MongoDB, n8n and WAHA private. Run the worker process continuously. Persist database, workflow, encryption key and WAHA session data. Host Chatwoot with a reachable HTTPS widget origin, PostgreSQL, Redis, Sidekiq and persistent attachments. Never forward local development ports to the internet.
- Monitor /health/ready, error rates, latency, queue age, failed and uncertain sends, disk space and worker health. Redact credentials and personal data. Encrypt backups including private certificates held in MongoDB and rehearse restore and rollback. Set retention and deletion policies and review child safety and file scanning.
- Repeat npm audit before release and review changes since the [clean audit](verification/audit.json). Run staged provider and restart tests, then obtain explicit deployment approval. Ollama and Twilio are optional and excluded.
