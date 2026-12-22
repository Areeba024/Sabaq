import React from "react";

import { Form, Field, Action, useApp, useData, api } from "./lib";
export function Inbox() {
  const [data, reload, state] = useData("/admin/inbox");
  if (state) return state;
  async function change(path, values) {
    await api("/admin/" + path, values, "PATCH");
    reload();
  }
  return (
    <section className="stack community">
      <h2>Inbox</h2>
      <h3>Support requests</h3>
      {!data.tickets.length && <p>No support requests yet.</p>}
      {data.tickets.map((x) => (
        <article className="panel stack pad" key={x._id}>
          <small>
            {x.resolved ? "Resolved" : "Open"} · {x._id}
          </small>
          <strong>{x.email}</strong>
          <p>{x.message}</p>
          <div className="row">
            <a className="under" href={"mailto:" + encodeURIComponent(x.email)}>
              Reply by email
            </a>
            <Action
              className="choice"
              run={() => change("support/" + x._id, { resolved: !x.resolved })}
            >
              {x.resolved ? "Reopen" : "Mark resolved"}
            </Action>
          </div>
        </article>
      ))}
      <h3>Feedback</h3>
      {!data.feedback.length && <p>No feedback to review yet.</p>}
      {data.feedback.map((x) => (
        <article className="panel pad stack" key={x._id}>
          <b>
            ★ {x.rating} / 5 · {x.status}
          </b>
          <p>{x.comment}</p>
          <small>
            {x.consent
              ? "Writer allows public sharing"
              : "Private · Approval keeps this comment private"}
          </small>
          <div className="row">
            {["approved", "declined"]
              .filter((v) => v !== x.status)
              .map((status) => (
                <Action
                  key={status}
                  className="choice"
                  run={() =>
                    change("feedback/" + x._id, {
                      status,
                      updatedAt: x.updatedAt,
                    })
                  }
                >
                  {status === "approved" ? "Approve" : "Decline"}
                </Action>
              ))}
          </div>
        </article>
      ))}
    </section>
  );
}
export function SettingsExtras() {
  const { user, notify } = useApp();
  return (
    <>
      <section className="panel pad stack">
        <h3>Appearance</h3>
        <p>
          These preferences apply on this browser. Sabaq also respects your
          device’s reduced motion setting.
        </p>
        <Form
          submit={async (d) => {
            localStorage.theme = d.theme;
            localStorage.motion = d.motion;
            localStorage.qalam = d.pen ? "on" : "off";
            window.dispatchEvent(new Event("appearance"));
            notify("Appearance saved.");
          }}
        >
          <label>
            Theme
            <select name="theme" defaultValue={localStorage.theme || "emerald"}>
              <option value="emerald">Emerald</option>
              <option value="indigo">Indigo</option>
              <option value="cedar">Cedar</option>
            </select>
          </label>
          <label>
            Motion
            <select
              name="motion"
              defaultValue={localStorage.motion || "system"}
            >
              <option value="system">Follow device</option>
              <option value="reduce">Reduce motion</option>
            </select>
          </label>
          <label className="consent">
            <input
              type="checkbox"
              name="pen"
              defaultChecked={localStorage.qalam !== "off"}
            />
            Use the qalam cursor with a mouse
          </label>
          <button className="btn">Save appearance</button>
        </Form>
      </section>
      <section className="panel pad stack">
        <h3>Change password</h3>
        {user.sample ? (
          <p>Shared demo accounts have fixed passwords.</p>
        ) : (
          <Form
            submit={async (d, f) => {
              if (d.next !== d.confirm)
                throw Error("The passwords do not match.");
              await api(
                "/password",
                { current: d.current, next: d.next },
                "PATCH",
              );
              f.reset();
              notify("Password changed. Other sessions signed out.");
            }}
          >
            {["current", "next", "confirm"].map((name, i) => (
              <Field
                key={name}
                type="password"
                label={
                  [
                    "Current password",
                    "New password · 8 or more characters",
                    "Confirm new password",
                  ][i]
                }
                name={name}
                autoComplete={i ? "new-password" : "current-password"}
                minLength={8}
                maxLength={72}
                required
              />
            ))}
            <button className="btn">Update password</button>
          </Form>
        )}
      </section>
    </>
  );
}
