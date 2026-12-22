import { applicationMail } from "./mail.js";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { randomUUID } from "node:crypto";
import { vector } from "./intelligence.js";
import { User, Policy, Lesson } from "./data.js";

export const maxBytes = 5 * 1024 * 1024;
export const types = {
  "application/pdf": "pdf",
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
};
export function requireRule(condition, message, status = 400) {
  if (!condition) throw Object.assign(Error(message), { status });
}
export async function certificate(bytes, mime) {
  const format = types[mime];
  requireRule(
    Buffer.isBuffer(bytes) && bytes.length > 0 && bytes.length <= maxBytes,
    "Choose a certificate up to 5 MB.",
  );
  try {
    if (format === "pdf") {
      if (
        !bytes.subarray(0, 5).equals(Buffer.from("%PDF-")) ||
        !bytes.subarray(-1024).includes("%%EOF")
      )
        throw Error();
      const doc = await PDFDocument.load(bytes, { throwOnInvalidObject: true });
      if (!doc.getPageCount()) throw Error();
    } else {
      const img = sharp(bytes, { limitInputPixels: 24000000, failOn: "error" });
      if ((await img.metadata()).format !== format) throw Error();
      await img.resize(64, 64).toBuffer();
    }
  } catch {
    throw Object.assign(
      Error(
        "Invalid certificate. Upload a readable PDF, JPEG, PNG or WebP matching its file type.",
      ),
      { status: 415 },
    );
  }
  return {
    certificate: bytes,
    certificateId: randomUUID(),
    certificateMime: mime,
  };
}
export function hasContact(text) {
  const s = text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\p{Cf}/gu, "")
    .replace(/[\[(]\s*(at|dot)\s*[\])]/g, " $1 ");
  return (
    /@|https?:|www\.|whats\s*app|telegram|instagram|wa\.me|t\.me\/|\b(?:at|\[at\])\s+[\w.-]+\s+(?:dot|\[dot\])\s+\w+|\b(?:email|phone|call|text|contact|dm)\s*(?:me|:)|\b\w+\.(?:com|net|org|pk)\b/i.test(
      s,
    ) ||
    (
      s.match(
        /\p{Nd}|\b(?:zero|one|two|three|four|five|six|seven|eight|nine)\b/gu,
      ) || []
    ).length >= 7
  );
}
export async function threshold() {
  return (await Policy.findById("screening"))?.threshold ?? 75;
}
async function assess(t) {
  const reasons = [];
  const complete = !!(
    t.email &&
    t.name &&
    t.gender &&
    t.qualification &&
    t.bio &&
    t.rate &&
    t.years != null &&
    t.languages?.length &&
    t.courses?.length
  );
  const available = !!(t.hours?.length && t.days?.length);
  if (!complete) reasons.push("Complete all profile fields.");
  if (!/^\+[1-9]\d{7,14}$/.test(t.phone || ""))
    reasons.push("Add a phone number with country code.");
  if (!t.certificateId) reasons.push("Upload a certificate.");
  if (hasContact([t.name, t.bio, t.qualification].join(" ")))
    reasons.push("Remove contact details from your public profile.");
  if (!available) reasons.push("Set your weekly availability.");
  let relevance = 0;
  try {
    const [statement, reference] = await Promise.all([
      vector(t.bio || ""),
      vector(
        "I teach Quran recitation, Tajweed, Arabic letters, memorisation and Tafseer with guided lessons, patient correction and revision for students.",
      ),
    ]);
    const similarity = statement.reduce(
      (sum, x, i) => sum + x * reference[i],
      0,
    );
    relevance = Math.round(25 * Math.min(1, Math.max(0, similarity / 0.65)));
  } catch {
    reasons.push("Local model unavailable. Submit again later.");
  }
  const breakdown = {
    credentials: (t.qualification ? 10 : 0) + (t.certificateId ? 20 : 0),
    experience: Math.min(20, 4 * (t.years || 0)),
    relevance,
    completeness: complete ? 15 : 0,
    availability: available ? 10 : 0,
  };
  return {
    breakdown,
    score: Object.values(breakdown).reduce((sum, v) => sum + v, 0),
    reasons,
  };
}
export async function decide(t, changes = {}, override = null, actor = null) {
  const profile = { ...t.toObject(), ...changes };
  const [result, cutoff] = await Promise.all([assess(profile), threshold()]);
  const eligible = !result.reasons.length;
  const passed = eligible && result.score >= cutoff;
  if (result.score < cutoff)
    result.reasons.push("Score below the current threshold of " + cutoff + ".");
  let status = passed ? "approved" : "pending",
    verified = false,
    listing = passed ? "Auto-screened" : "Pending";
  if (override) {
    if (["verified", "approved"].includes(override))
      requireRule(eligible, "Mandatory requirements are incomplete.", 409);
    verified = override === "verified";
    status = verified ? "approved" : override;
    listing = verified
      ? "Verified"
      : status === "approved"
        ? "Admin approved"
        : status === "pending"
          ? "Pending"
          : "Rejected";
  } else if (
    t.listing === "Rejected" ||
    (t.listing === "Pending" && t.screening?.manual)
  ) {
    status = "pending";
    listing = "Pending";
    result.reasons.push("Awaiting administrator review.");
  }
  if (
    (status !== "approved" && t.status === "approved") ||
    (t.verified && !verified)
  ) {
    requireRule(
      !(await Lesson.exists({
        tutor: t.id,
        status: "confirmed",
        start: { $gt: new Date() },
        ...(status === "approved" ? { learnerType: { $ne: "adult" } } : {}),
      })),
      "Resolve affected future bookings before changing access.",
      409,
    );
  }
  const screening = {
    ...result,
    threshold: cutoff,
    listing,
    manual:
      !!override || result.reasons.includes("Awaiting administrator review."),
    actor: actor || "automatic",
    at: new Date(),
    certificateId: profile.certificateId,
  };
  return { status, listing, verified, screening };
}
export async function review(t, changes = {}, override = null, actor = null) {
  const decision = await decide(t, changes, override, actor);
  const updated = await User.findOneAndUpdate(
    { _id: t.id, __v: t.__v },
    {
      $set: { ...changes, ...decision },
      $push: { decisions: decision.screening },
      $inc: { __v: 1 },
    },
    { returnDocument: "after" },
  );
  requireRule(
    updated,
    "Application changed. Refresh to review the latest version.",
    409,
  );
  if (t.listing !== updated.listing) await applicationMail(updated);
  return updated;
}
