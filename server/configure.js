import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { parse } from "dotenv";
const file = ".env";
let data = fs.readFileSync(fs.existsSync(file) ? file : ".env.example", "utf8");
const values = parse(data);
for (const key of [
  "CW_SECRET",
  "PG_PASSWORD",
  "REDIS_PASSWORD",
  "N8N_SECRET",
  "N8N_ENCRYPTION_KEY",
  "WAHA_KEY",
  "WAHA_DASHBOARD_PASSWORD",
]) {
  if (values[key]) continue;
  const pattern = new RegExp("^" + key + "=.*$", "m");
  const line =
    key + "=" + randomBytes(key === "CW_SECRET" ? 64 : 32).toString("hex");
  if (pattern.test(data)) data = data.replace(pattern, line);
  else data += "\n" + line + "\n";
}
fs.writeFileSync(file, data, { mode: 0o600 });
console.log(
  "Local keys ready in .env. Keep this file private. Existing non-empty values were preserved.",
);
