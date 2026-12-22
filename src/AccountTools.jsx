import { SettingsExtras } from "./Inbox";

import React, { useState, useEffect, useRef } from "react";
import { Send } from "lucide-react";
import { Form, Action, Field, Group, api, useData, useApp } from "./lib";

import { hours, hourLabel, fmt } from "../shared";
export function Schedule() {
  const { user, update, notify } = useApp();
  const [hs, h] = useState(user.hours),
    [ds, d] = useState(user.days);
  return (
    <>
      <h2>Weekly availability</h2>
      <section className="panel pad stack">
        <p>
          Choose days and start times in PKT for the next two weeks. Existing
          bookings stay in place.
        </p>
        <Group
          list={[1, 2, 3, 4, 5, 6, 0]}
          value={ds}
          change={d}
          label={(i) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i]}
        />
        <Group list={hours} label={hourLabel} value={hs} change={h} />
        <Action
          className="btn"
          disabled={!ds.length || !hs.length}
          run={async () => {
            update(
              await api("/availability", { hours: hs, days: ds }, "PATCH"),
            );
            notify("Availability saved.");
          }}
        >
          Save times
        </Action>
      </section>
    </>
  );
}
export function Messages({ rows }) {
  const { user } = useApp();
  const [data, reload, state] = useData("/messages", 5000);
  const contacts = Object.fromEntries(
    rows
      .filter((b) => ["confirmed", "completed"].includes(b.status))
      .map((b) =>
        user.role === "student"
          ? [b.tutor, b.tutorName]
          : [b.student, b.studentName],
      ),
  );
  const [id, pick] = useState(""),
    to = contacts[id] ? id : Object.keys(contacts)[0];
  const log = useRef();
  const messages = data?.filter((m) => m.from === to || m.to === to) || [];
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages.length, to]);
  if (!to) return <p>Messages open after a trial is booked.</p>;
  return (
    state || (
      <>
        <h2>Messages</h2>
        <select
          aria-label="Conversation"
          value={to}
          onChange={(e) => pick(e.target.value)}
        >
          {Object.entries(contacts).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <div className="panel pad stack">
          <div className="log" ref={log}>
            {!messages.length && <p>Say salam and agree on a meeting link.</p>}
            {messages.map((m) => (
              <div
                key={m._id}
                className={"bubble " + (m.from === user._id ? "mine" : "")}
              >
                {m.text}
                <small>{fmt(m.createdAt)} PKT</small>
              </div>
            ))}
          </div>
          <Form
            className="inline"
            key={to}
            submit={async (d, f) => {
              await api("/messages", { to, ...d });
              f.reset();
              reload();
            }}
          >
            <input
              aria-label="Message"
              name="text"
              placeholder="Write a message…"
              maxLength="1200"
              required
            />
            <button className="btn" aria-label="Send">
              <Send />
            </button>
          </Form>
        </div>
      </>
    )
  );
}
export function Preferences() {
  const { user, update, notify, demo, mail } = useApp();
  return (
    <>
      <h2>Settings</h2>
      <h3>Profile and notifications</h3>
      <Form
        className="panel pad stack"
        submit={async (d) => {
          update(
            await api(
              "/settings",
              {
                ...d,
                optIn: !!d.optIn,
                ...(mail ? { emailReminders: !!d.emailReminders } : {}),
              },
              "PATCH",
            ),
          );
          notify("Settings saved.");
        }}
      >
        <Field
          label="Name"
          name="name"
          readOnly={user.role === "tutor"}
          defaultValue={user.name}
          required
        />
        <Field label="Account email" value={user.email} readOnly />
        <Field
          label="WhatsApp number including country code"
          name="phone"
          type="tel"
          placeholder="+923001234567"
          defaultValue={user.phone || ""}
        />
        <label className="row">
          <input name="optIn" type="checkbox" defaultChecked={user.optIn} />
          Send me booking updates by WhatsApp or SMS.
        </label>
        {mail && (
          <>
            <label className="row">
              <input
                type="checkbox"
                name="emailReminders"
                defaultChecked={user.emailReminders}
              />
              Email me upcoming trial reminders.
            </label>
            {user.emailVerified ? (
              <small>Email verified</small>
            ) : (
              <Action
                className="under"
                run={async () => {
                  await api("/resend", {});
                  notify(
                    "Check your inbox. Verification requests are limited to one per minute.",
                  );
                }}
              >
                Resend verification email
              </Action>
            )}
          </>
        )}
        {demo && <small>Local demo · No external messages will be sent.</small>}
        <button className="btn">Save changes</button>
      </Form>
      <SettingsExtras />
    </>
  );
}
