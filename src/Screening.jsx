import React, { useState } from "react";
import { Action, Field, Form, Link, api, useApp } from "./lib";
import { FileCheck2, ShieldCheck } from "lucide-react";
import "./screening.css";

const categories = [
  ["credentials", "Certificate & qualification", 30],
  ["experience", "Experience", 20],
  ["relevance", "Teaching statement", 25],
  ["completeness", "Profile", 15],
  ["availability", "Availability", 10],
];
function Score({ result }) {
  if (!result) return <p>Awaiting the first screening.</p>;
  return (
    <div className="stack report">
      <div className="between">
        <h3>{result.listing}</h3>
        <strong>{result.score} / 100</strong>
      </div>
      <small>Screening threshold · {result.threshold} points</small>
      {categories.map(([key, title, max]) => (
        <div key={key}>
          <div className="between">
            <span>{title}</span>
            <b>
              {result.breakdown[key]} / {max}
            </b>
          </div>
          <progress
            aria-label={title}
            max={max}
            value={result.breakdown[key]}
          />
        </div>
      ))}
      {result.reasons.map((reason) => (
        <p key={reason}>{reason}</p>
      ))}
    </div>
  );
}
export function Application() {
  const { user: u, update, notify } = useApp();
  if (u.sample)
    return (
      <div className="panel pad stack">
        <h3>Demo profile</h3>
        <p>
          Adult learners only. Use a new tutor account to try certificate
          screening.
        </p>
      </div>
    );
  return (
    <section className="panel pad stack screening">
      <div className="row">
        <FileCheck2 />
        <h3>Your application</h3>
      </div>
      <Score result={u.screening} />
      <p>
        {u.verified
          ? "Open to adults and children."
          : u.status === "approved"
            ? "Listed for adults only. Child bookings require an administrator to verify your certificate."
            : "Your profile is hidden until it meets the listing requirements."}
      </p>
      {u.certificateId && (
        <a className="under" href={"/api/certificates/" + u._id} download>
          Download my certificate
        </a>
      )}
      {!u.verified && (
        <>
          <Form
            submit={async ({ file }, form) => {
              if (file.size > 5242880) throw Error("Choose a file up to 5 MB.");
              const response = await fetch("/api/certificate", {
                method: "POST",
                headers: { "Content-Type": file.type },
                body: file,
                signal: AbortSignal.timeout(30000),
              });
              const result = await response.json();
              if (!response.ok) throw Error(result.error || "Upload failed.");
              update(result);
              form.reset();
              notify("Certificate saved. Screening updated.");
            }}
          >
            <Field
              label="Private certificate · PDF, PNG, JPEG or WebP up to 5 MB"
              type="file"
              name="file"
              accept="application/pdf,image/png,image/jpeg,image/webp"
              required
            />
            <small>Only you and administrators can download this file.</small>
            <button className="btn">
              {u.certificateId ? "Replace certificate" : "Upload certificate"}
            </button>
          </Form>
          <Link className="under" to="/schedule">
            Set weekly availability →
          </Link>
          <details open={!u.phone}>
            <summary>Update application details</summary>
            <Form
              submit={async (d) => {
                update(await api("/application", d, "PATCH"));
                notify("Application screened.");
              }}
            >
              <Field
                label="Private phone with country code"
                name="phone"
                type="tel"
                defaultValue={u.phone}
                placeholder="+923001234567"
                required
              />
              <Field
                label="Qualifications"
                name="qualification"
                defaultValue={u.qualification}
                required
                minLength={4}
                maxLength={160}
              />
              <Field
                label="Teaching statement"
                name="bio"
                rows={5}
                defaultValue={u.bio}
                required
                minLength={25}
                maxLength={700}
              />
              <button className="btn outline">Save and screen again</button>
            </Form>
          </details>
        </>
      )}
    </section>
  );
}
export function Threshold({ value, refresh }) {
  const { notify } = useApp();
  return (
    <section className="panel pad stack screening">
      <div className="row">
        <ShieldCheck />
        <h3>Teacher screening</h3>
      </div>
      <p>
        Complete applications at or above the threshold are listed for adults.
        Only verified teachers can accept children.
      </p>
      <Form
        className="row"
        submit={async (d) => {
          await api(
            "/admin/threshold",
            { threshold: Number(d.threshold) },
            "PATCH",
          );
          refresh();
          notify("Threshold updated.");
        }}
      >
        <Field
          type="number"
          name="threshold"
          label="Threshold out of 100"
          defaultValue={value}
          min={0}
          max={100}
          required
        />
        <button className="btn">Save threshold</button>
      </Form>
      <small>
        Applies to future screenings. Existing decisions stay in place.
      </small>
    </section>
  );
}
export function Review({ u, refresh }) {
  const [token, set] = useState(""),
    [checked, confirm] = useState(false);
  const { notify } = useApp();
  if (u.sample || u.demoProfile)
    return <small>Demo profile · Adult learners only</small>;
  async function decide(status) {
    await api("/admin/tutors/" + u._id, { status, token, checked }, "PATCH");
    confirm(false);
    set("");
    refresh();
    notify("Decision recorded.");
  }
  return (
    <div className="stack screening">
      <Score result={u.screening} />
      {u.certificateId && !u.verified && (
        <>
          <Action
            className="btn outline"
            run={async () => {
              const r = await fetch("/api/certificates/" + u._id);
              if (!r.ok) throw Error("Certificate unavailable.");
              const url = URL.createObjectURL(await r.blob());
              const a = document.createElement("a");
              a.href = url;
              a.download =
                "certificate-" +
                u._id +
                "." +
                r.headers.get("Content-Type").split("/")[1];
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 30000);
              set(r.headers.get("X-Review-Token"));
              confirm(false);
            }}
          >
            Download certificate
          </Action>
          <label className="row">
            <input
              type="checkbox"
              disabled={!token}
              checked={checked}
              onChange={(e) => confirm(e.target.checked)}
            />
            I checked this certificate and the teacher’s qualifications.
          </label>
          <Action
            className="btn"
            disabled={!checked}
            run={() => decide("verified")}
          >
            Verify for children and adults
          </Action>
        </>
      )}
      {u.verified && (
        <a className="under" href={"/api/certificates/" + u._id} download>
          Download certificate
        </a>
      )}
      <div className="row">
        {u.status !== "approved" && (
          <Action className="choice" run={() => decide("approved")}>
            Approve for adults
          </Action>
        )}
        {u.status !== "pending" && (
          <Action className="choice" run={() => decide("pending")}>
            Return to review
          </Action>
        )}
        {u.status !== "rejected" && (
          <Action className="choice" run={() => decide("rejected")}>
            Reject
          </Action>
        )}
      </div>
      <details>
        <summary>Decision history ({u.decisions?.length || 0})</summary>
        {u.decisions
          ?.slice()
          .reverse()
          .map((d, i) => (
            <details key={i}>
              <summary>
                {new Date(d.at).toLocaleString()} ·{" "}
                {d.actor === "automatic" ? "Automatic" : "Admin"} · {d.listing}
              </summary>
              <Score result={d} />
            </details>
          ))}
      </details>
    </div>
  );
}
