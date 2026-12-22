# Pre-change baseline

Git HEAD 8ad0b0b had uncommitted work. The local pre-change ZIP in Windows Temp includes 106 tracked and untracked files. Credentials, ignored build output and database directories were excluded. The active index and branch were left alone.

Inspected the README, integration and lab guides, package manifests, environment keys and presence, local Compose bindings, API and UI modules, schemas, workflow and previous tests. The original implementation had stored email addresses and a mailto support reply link, but no SMTP transport, verification, recovery or email outbox. The shared Photo component used two composite PNGs. The learner dashboard supported adding profiles only.

Before code changes, npm test passed 25 of 25, npm run build passed and npm run test:ui passed both suites. See baseline-0.txt through baseline-2.txt. These were local tests with isolated MongoDB 9.0.9 and installed Chrome. The fixture requests MongoDB 7.0.14 by default. No live provider delivery was inferred.

Initial npm audit reported 3 critical package findings (mongodb, mongoose, mongodb-memory-server-core) and 4 high (sharp, @huggingface/transformers, tar, playwright), including transitive dependencies.
