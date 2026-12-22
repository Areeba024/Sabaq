import { Schedule, Messages, Preferences } from "./AccountTools";
import { Admin } from "./Admin";
import { Lessons } from "./Lessons";

import { Inbox } from "./Inbox";
import { Application } from "./Screening";
import React from "react";
import {
  CalendarDays,
  Users,
  Settings,
  MessagesSquare,
  House,
  Workflow,
  Heart,
  LogOut,
  Sprout,
} from "lucide-react";
import { Form, Action, Link, api, useData, useApp } from "./lib";

import { subjects } from "../shared";
const groups = {
  student: [
    ["classes", "My classes", CalendarDays],
    ["progress", "Progress", Sprout],
  ],
  tutor: [
    ["schedule", "Schedule", CalendarDays],
    ["students", "My students", Users],
  ],
  admin: [
    ["users", "People", Users],
    ["inbox", "Inbox", MessagesSquare],
    ["automation", "Automation", Workflow],
  ],
};
export function Dashboard({ page }) {
  const { user: u, logout } = useApp();
  const links = [
    ["dashboard", "Overview", House],
    ...groups[u.role],
    ...(u.role === "admin" ? [] : [["messages", "Messages", MessagesSquare]]),
    ["settings", "Settings", Settings],
  ];
  const [lessons, reload, state] = useData("/lessons", 30000);
  const [admin, refresh, loading] = useData(
    u.role === "admin" && ["dashboard", "users", "automation"].includes(page)
      ? "/admin"
      : null,
  );
  if (!links.some(([url]) => url === page))
    return (
      <main className="page narrow">
        This page belongs to another role.{" "}
        <Link className="under" to="/dashboard">
          Overview
        </Link>
      </main>
    );
  return (
    <main className="workspace container">
      <aside className="sidebar">
        <b>
          {u.role === "student"
            ? "Learning"
            : u.role === "admin"
              ? "Admin"
              : "Teaching"}{" "}
          space
        </b>
        {links.map(([url, title, Icon]) => (
          <Link
            className={url === page ? "active" : ""}
            key={url}
            to={"/" + url}
          >
            <Icon />
            {title}
          </Link>
        ))}
        {u.role === "student" && (
          <Link to="/tutors?saved">
            <Heart /> Saved tutors
          </Link>
        )}
        <Action run={logout}>
          <LogOut /> Log out
        </Action>
      </aside>
      <section className="stack work">
        {u.role === "tutor" && page === "dashboard" ? (
          <Application />
        ) : (
          u.role === "tutor" &&
          u.status !== "approved" && (
            <p className="panel pad">
              Application {u.status}. Your profile is currently hidden.
            </p>
          )
        )}
        {state ||
          loading ||
          (page === "inbox" ? (
            <Inbox />
          ) : page === "settings" ? (
            <Preferences />
          ) : page === "messages" ? (
            <Messages rows={lessons} />
          ) : page === "schedule" ? (
            <>
              <Schedule />
              <Lessons rows={lessons} reload={reload} />
            </>
          ) : page === "users" || page === "automation" ? (
            <Admin page={page} admin={admin} refresh={refresh} />
          ) : page === "dashboard" ? (
            <Overview rows={lessons} reload={reload} admin={admin} />
          ) : (
            <Lessons rows={lessons} page={page} reload={reload} />
          ))}
      </section>
    </main>
  );
}
function Overview({ rows, admin, reload }) {
  const { user: u, update } = useApp();
  const next = rows.filter(
    (b) => b.status === "confirmed" && Date.parse(b.start) > Date.now(),
  );
  const complete = rows.filter((b) => b.status === "completed");
  return (
    <>
      <h2>Assalamu alaikum, {u.name.split(" ")[0]}</h2>
      <div className="metrics">
        {[
          ["Upcoming", next.length],
          ["Completed", complete.length],
          u.role === "admin"
            ? [
                "Pending tutors",
                admin.users.filter((x) => x.status === "pending").length,
              ]
            : u.role === "student"
              ? ["Saved tutors", u.saved.length]
              : [
                  "Learners",
                  new Set(
                    rows
                      .filter((r) => r.status !== "cancelled")
                      .map((r) => r.student + r.learner),
                  ).size,
                ],
        ].map(([k, v]) => (
          <div className="panel pad stack tight" key={k}>
            <small>{k}</small>
            <h3>{v}</h3>
          </div>
        ))}
      </div>
      {u.role === "student" && (
        <section className="panel pad stack">
          <h3>Learner profiles</h3>
          <div className="row">
            {[u.name, ...u.adults, ...u.children].map((n) => (
              <span className="tag" key={n}>
                {n} / {u.children.includes(n) ? "Child" : "Adult"}
              </span>
            ))}
          </div>
          <Form
            className="inline"
            submit={async (d, f) => {
              update(await api("/children", d));
              f.reset();
            }}
          >
            <label>
              Learner type
              <select name="learnerType">
                <option value="child">Child</option>
                <option value="adult">Adult</option>
              </select>
            </label>
            <input
              aria-label="Learner name"
              placeholder="Learner name"
              name="name"
              required
              maxLength="35"
            />
            <button className="btn outline">Add learner</button>
          </Form>
        </section>
      )}
      {u.role === "admin" && (
        <section className="panel pad stack">
          <h3>Trial demand by course</h3>
          {subjects.map((s) => {
            let n = rows.filter(
              (r) => r.course === s && r.status !== "cancelled",
            ).length;
            return (
              <div key={s}>
                <div className="between">
                  <span>{s}</span>
                  {n}
                </div>
                <progress
                  aria-label={s}
                  value={n}
                  max={Math.max(rows.length, 1)}
                />
              </div>
            );
          })}
        </section>
      )}
      <Lessons
        rows={u.role === "admin" ? rows : next.slice(0, 3)}
        page={u.role === "admin" ? "admin" : "next"}
        reload={reload}
      />
    </>
  );
}
