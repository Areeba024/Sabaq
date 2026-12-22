# Connecting the lab services on Windows

The web app can run by itself. The four-service messaging path needs local accounts and a paired phone. Read through once before activating delivery. Use an authorised test number and consented recipients. Never post .env or QR codes in class screenshots.

## 1. Local services

Start Docker Desktop in Linux container mode. From the extracted Sabaq folder run the commands below in PowerShell. The supplied compose.yaml uses separate volumes for these services. Chatwoot uses PostgreSQL with the vector extension, so Docker may download pgvector/pgvector:pg16 even if postgres:16-alpine was downloaded earlier. The main MERN app continues to use MongoDB.

```powershell
npm.cmd ci
npm.cmd run configure
docker compose config --quiet
docker compose up -d postgres redis
docker compose run --rm rails bundle exec rails db:chatwoot_prepare
docker compose up -d
docker compose ps
```

The configure command creates or extends .env with local secrets. It preserves non-empty key values. Keep that file for subsequent starts to avoid losing access to stored credentials. The Docker configuration is for localhost only. If containers fail, inspect docker compose logs --tail 80 rails sidekiq n8n waha. The service images follow the tags in the installation chat. Record working image digests once tested. Stop services with docker compose stop. Start them again with docker compose up -d.

## 2. Chatwoot support

1. Open http://localhost:3001 and complete initial owner setup. Create a Website inbox for http://localhost:3000. Assign an agent. Copy the public website token from the widget script.
2. In .env set CHATWOOT_URL=http://localhost:3001 and CHATWOOT_TOKEN to that public token. No agent API key belongs in the React app.
3. Restart Sabaq. Open Ask Noor and select Talk to support. Test a reply from the separate agent dashboard. The website widget is a human support channel. Learner–tutor messages stay inside Sabaq. Chatwoot does not automatically receive the Noor transcript.

### Local Docker resource checks

This laptop runs a Docker VM with 1.92 GiB usable memory and 1 GiB swap. The local Compose settings allow two concurrent Sidekiq jobs, one to three Puma threads and a single n8n publication worker. These settings trade throughput for lower peak demand. Keep the original named volumes when recreating services.

For a cold start, bring up PostgreSQL and Redis first. Start n8n and WAHA, wait for readiness, then start Rails. Wait for http://localhost:3001/ to respond before starting Sidekiq. For an existing running WAHA instance leave it running. Use `docker compose up -d --no-deps --pull never rails` and the equivalent command for sidekiq when applying local worker changes.

Check `docker stats --no-stream` and `docker exec sabaq-tools-n8n-1 cat /proc/meminfo /proc/pressure/memory`. Watch MemAvailable, SwapFree and sustained full memory stalls alongside editor response times and SQLite errors. Low free swap can persist after demand falls. If pressure and write timeouts recur, schedule a Docker Desktop maintenance window. Check host memory first, then consider more VM memory and swap in Resources. Applying global settings can interrupt WhatsApp. Recheck pairing and both web services after a restart. Never clear database files, WAL files or volumes to reclaim memory.

## 3. WAHA and n8n

1. Open http://localhost:3002/dashboard with username admin and the local WAHA_DASHBOARD_PASSWORD. Enter WAHA_KEY for the API when prompted. Start the default session and pair a dedicated test phone using Linked devices. Confirm it is working.
2. Open http://localhost:5678 and create your local n8n owner account. Import workflows/Sabaq-notifications.json from disk.
3. On Booking notice, attach a Header Auth credential with name x-sabaq-key and the value of N8N_SECRET. On WhatsApp via WAHA attach a separate Header Auth credential with name X-Api-Key and the value of WAHA_KEY. The internal URL uses the Docker service name waha.
4. On SMS fallback, replace REPLACE_WITH_ACCOUNT_SID in the URL and REPLACE_WITH_TWILIO_NUMBER in the form. Attach Basic Auth with the Twilio account SID and auth token. SMS can cost money. To test WhatsApp only, remove the SMS fallback node and set the WhatsApp node to stop on error. The app retries unsuccessful calls.
5. Publish or activate the workflow. Set N8N_URL=http://localhost:5678/webhook/sabaq-notice in .env. Use the production webhook path. A successful workflow returns a JSON object with accepted set to true when a provider returns an identifier.
6. If using a different install, adjust ports, hostnames, session name and credentials. A localhost URL inside a container refers to that container.

## 4. Enable real integrations in an isolated test database

Use a different, empty database. Demo shortcuts deliberately cannot send phone messages. Set these values in .env with a new admin email and a private password of at least 12 characters.

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/sabaq_integration
DEMO_MODE=false
ADMIN_EMAIL=
ADMIN_PASSWORD=
```

Start with npm.cmd start. The first launch creates the admin account if the email is unused. Remove ADMIN_PASSWORD from .env after the first successful login. Register a tutor, upload their certificate and set weekly times. Check the listing in People. An eligible adult listing is enough for this test. Create an adult learner account. Use separate browser profiles or log out between roles. On both accounts enter an international number in Settings and opt in. Book a trial. Verify the automation log, n8n execution and actual receipt. Repeat for rescheduling and cancellation. Keep the server running for a reminder during the hour preceding a trial.

A notification transmits only the opted-in destination and the message body to the workflow. Use a dedicated phone. Do not expose these local containers to the internet. Inspect provider history before manually retrying an uncertain attempt. If a third-party service changes its API, verify the imported workflow against that installed version.

## 5. Optional generative support answers

If Ollama is installed locally, run ollama pull llama3.2 and ensure its server is running. Set OLLAMA_URL=http://127.0.0.1:11434 and OLLAMA_MODEL=llama3.2. Restart Sabaq using npm start. Ask about rescheduling. The backend retrieves a knowledge passage, passes it and the question to the model, and shows the source title. A timeout falls back to the stored passage. Local semantic retrieval and booking work without Ollama.

## Verification boundary

The API suite tests authenticated requests to a local stand-in webhook, retry handling and consent. Live n8n import, Docker startup, account credentials, QR pairing, actual phone delivery, Chatwoot handoff and local Ollama generation require separate on-device verification. The admin configuration labels report supplied settings, not service health.
