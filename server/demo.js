// Isolated one-command demo for users without a running MongoDB service.
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
const dbPath = resolve(".local-demo");
await mkdir(dbPath, { recursive: true });
const server = await MongoMemoryServer.create({
  binary: { version: "7.0.14" },
  instance: {
    dbPath,
    storageEngine: "wiredTiger",
    args:
      process.platform === "win32"
        ? []
        : [
            "--nounixsocket",
            "--setParameter",
            "diagnosticDataCollectionEnabled=false",
          ],
  },
});
process.env.MONGODB_URI = server.getUri("sabaq_local");
process.env.DEMO_MODE = "true";
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, async () => {
    await server.stop({ doCleanup: false });
    process.exit(0);
  });
await import("./start.js");
