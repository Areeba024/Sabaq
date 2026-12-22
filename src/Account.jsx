import React, { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Send,
  Users,
  BookOpen,
  Settings,
  MessagesSquare,
  House,
  ChartNoAxesCombined,
  Workflow,
  Heart,
  LogOut,
  ShieldCheck,
  Sprout,
} from "lucide-react";
import {
  Form,
  Action,
  Field,
  Link,
  Group,
  api,
  go,
  useData,
  useApp,
  Modal,
} from "./lib";
import { Booking } from "./Public";
import { subjects, languages, hours, hourLabel, fmt } from "../shared";
export function Auth({ apply }) {
  const { user, update, demo } = useApp();
  const params = new URLSearchParams(location.search);
  const [reg, set] = useState(apply || params.has("signup"));
  const [cs, select] = useState([]),
    [ls, pick] = useState([]);
  const finish = (u) => {
    update(u);
    go((u.role === "student" && params.get("next")) || "/dashboard", true);
  };
  if (user)
    return (
      <main className="page narrow">
        <Link to="/dashboard" className="btn">
          Go to dashboard
        </Link>
      </main>
    );
  return (
    <main className="page narrow stack">
      <section className="panel pad stack">
        <h2>
          {apply
            ? "Teach with Sabaq"
            : reg
              ? "Create your account"
              : "Welcome back"}
        </h2>
        <p>
          {apply
            ? "Introduce yourself for review. Your approved profile will be visible to learners."
            : reg
              ? "Create an adult account for yourself or your children."
              : "Sign in to manage your lessons."}
        </p>
        <Form
          submit={async (data) => {
            if (apply) {
              if (!cs.length || !ls.length)
                throw Error("Select courses and languages.");
              Object.assign(data, {
                courses: cs,
                languages: ls,
                years: Number(data.years),
                rate: Number(data.rate),
                role: "tutor",
              });
            }
            finish(await api(reg ? "/register" : "/login", data));
          }}
        >
          {reg && (
            <Field
              label="Full name"
              name="name"
              minLength="2"
              maxLength="60"
              required
            />
          )}
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <Field
            label="Password · 8 or more characters"
            name="password"
            type="password"
            autoComplete={reg ? "new-password" : "current-password"}
            minLength="8"
            maxLength="72"
            required
          />
          {apply && (
            <>
              <Field
                label="Gender"
                name="gender"
                options={["Female", "Male"]}
              />
              <Field
                label="Qualifications"
                name="qualification"
                minLength="4"
                maxLength="160"
                required
              />
              <div className="two">
                <Field
                  label="Years teaching"
                  name="years"
                  type="number"
                  min="0"
                  max="70"
                  required
                />
                <Field
                  label="Hourly rate in PKR"
                  name="rate"
                  type="number"
                  min="100"
                  max="50000"
                  required
                />
              </div>
              <b>Courses</b>
              <Group list={subjects} value={cs} change={select} />
              <b>Languages</b>
              <Group list={languages} value={ls} change={pick} />
              <Field
                label="Your teaching style · 25–700 characters"
                rows="4"
                name="bio"
                minLength="25"
                maxLength="700"
                required
              />
            </>
          )}
          <button className="btn">
            {apply ? "Submit application" : reg ? "Create account" : "Log in"}{" "}
            <ArrowRight />
          </button>
        </Form>
        {!apply && (
          <button className="under" onClick={() => set(!reg)}>
            {reg
              ? "Already registered? Log in"
              : "New to Sabaq? Create account"}
          </button>
        )}
        {demo && !apply && (
          <div className="divider stack tight">
            <small>Local demo · Try a role</small>
            <div className="row">
              {["student", "tutor", "admin"].map((role) => (
                <Action
                  key={role}
                  className="choice"
                  run={async () => finish(await api("/demo", { role }))}
                >
                  {role === "student"
                    ? "Parent"
                    : role === "tutor"
                      ? "Tutor"
                      : "Admin"}
                </Action>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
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
    u.role === "admin" ? "/admin" : "/me",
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
        {u.role === "tutor" && u.status !== "approved" && (
          <p className="panel pad">
            Application {u.status}. Your profile is currently hidden.
          </p>
        )}
        {state ||
          loading ||
          (page === "settings" ? (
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
            {[u.name, ...u.children].map((n) => (
              <span className="tag" key={n}>
                {n}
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
            <input
              aria-label="Child’s first name"
              placeholder="Child’s first name"
              name="name"
              required
              maxLength="35"
            />
            <button className="btn outline">Add child</button>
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
                <progress value={n} max={Math.max(rows.length, 1)} />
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
function ChangeTime({ lesson, done }) {
  const [t, refresh, state] = useData("/tutors/" + lesson.tutor);
  return (
    state || <Booking t={t} lesson={lesson} onDone={done} refresh={refresh} />
  );
}
function Lessons({ rows, reload, page }) {
  const { user, notify } = useApp();
  const [modal, open] = useState(null),
    [filter, filterBy] = useState("");
  const [action, b] = modal || [];
  const done = () => {
    reload();
    open(null);
    notify("Lesson updated.");
  };
  const send = async (d) => {
    await api("/lessons/" + b._id, { action, ...d }, "PATCH");
    done();
  };
  const labels = {
    next: "Coming up",
    classes: "My classes",
    progress: "Learning progress",
    students: "My students",
    admin: "All bookings",
  };
  const student = user.role === "student",
    tutor = user.role === "tutor";
  let list =
    page === "progress"
      ? rows.filter((r) => ["completed", "absent"].includes(r.status))
      : rows;
  const names = [...new Set(list.map((r) => r.learner))];
  if (filter) list = list.filter((x) => x.learner === filter);
  return (
    <>
      <div className="between">
        <h3>{labels[page] || "Teaching calendar"}</h3>
        {student && (
          <Link className="under" to="/tutors">
            Find tutors <ArrowRight />
          </Link>
        )}
      </div>
      {["progress", "students", "classes"].includes(page) &&
        names.length > 1 && (
          <select
            aria-label="Select learner"
            value={filter}
            onChange={(e) => filterBy(e.target.value)}
          >
            <option value="">All learners</option>
            {names.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        )}
      {page === "progress" && (
        <div className="milestone pad">
          <Sprout size={44} />
          <h3>
            {list.filter((b) => b.status === "completed").length} trials
            completed
          </h3>
          <p>Each completed trial adds a tutor note to your record.</p>
        </div>
      )}
      {!list.length && (
        <p className="panel pad">
          No lessons here yet.{" "}
          {student
            ? "Book a free trial to get started."
            : "New bookings will appear here."}
        </p>
      )}
      {list.map((r) => {
        const future = Date.parse(r.start) > Date.now(),
          active = r.status === "confirmed";
        return (
          <article key={r._id} className="panel pad stack">
            <div className="between">
              <strong>
                {r.course} · {r.learner}
              </strong>
              <span className="tag">{r.status}</span>
            </div>
            <span>
              <CalendarDays /> {fmt(r.start)} PKT
            </span>
            <small>
              {student
                ? "Tutor · " + r.tutorName
                : tutor
                  ? "Account · " + r.studentName
                  : r.studentName + " / " + r.tutorName}
            </small>
            {student && active && r.preparation && (
              <p>Noor’s tip · {r.preparation}</p>
            )}
            {r.note && <p>Tutor note · {r.note}</p>}
            {r.rating && (
              <p>
                {r.rating}/5 · {r.review}
              </p>
            )}
            <div className="row">
              {active && future && (
                <>
                  {student && (
                    <button
                      className="choice"
                      onClick={() => open(["reschedule", r])}
                    >
                      Reschedule
                    </button>
                  )}
                  <button
                    className="choice"
                    onClick={() => open(["cancel", r])}
                  >
                    Cancel
                  </button>
                </>
              )}
              {active &&
                !future &&
                tutor &&
                ["completed", "absent"].map((a) => (
                  <button
                    key={a}
                    className="choice"
                    onClick={() => open([a, r])}
                  >
                    Mark {a}
                  </button>
                ))}
              {student && !r.rating && r.status === "completed" && (
                <button className="choice" onClick={() => open(["review", r])}>
                  Leave review
                </button>
              )}
            </div>
          </article>
        );
      })}
      {modal && (
        <Modal close={() => open(null)}>
          {action === "reschedule" ? (
            <ChangeTime lesson={b} done={done} />
          ) : (
            <Form
              submit={(d) =>
                send({ ...d, ...(d.rating ? { rating: +d.rating } : {}) })
              }
            >
              <h3>
                {action === "cancel"
                  ? "Cancel this trial?"
                  : action === "review"
                    ? "Review your lesson"
                    : "Mark " + action}
              </h3>
              <p>
                {b.course} · {fmt(b.start)} PKT
              </p>
              {action === "review" ? (
                <>
                  <Field
                    label="Rating out of 5"
                    name="rating"
                    options={[5, 4, 3, 2, 1]}
                  />
                  <Field
                    name="review"
                    rows="3"
                    label="Public review"
                    required
                    maxLength="400"
                  />
                </>
              ) : (
                action !== "cancel" && (
                  <Field
                    name="note"
                    label="Feedback for the learner"
                    rows="4"
                    maxLength="600"
                    required
                  />
                )
              )}
              <button className="btn">
                {action === "cancel" ? "Yes, cancel trial" : "Save"}
              </button>
            </Form>
          )}
        </Modal>
      )}
    </>
  );
}
function Schedule() {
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
function Messages({ rows }) {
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
function Preferences() {
  const { user, update, notify, demo } = useApp();
  return (
    <>
      <h2>Settings</h2>
      <Form
        className="panel pad stack"
        submit={async (d) => {
          update(await api("/settings", { ...d, optIn: !!d.optIn }, "PATCH"));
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
        {demo && <small>Local demo · No external messages will be sent.</small>}
        <button className="btn">Save changes</button>
      </Form>
    </>
  );
}
function Fit({ id }) {
  const [courses, set] = useState(null);
  return courses ? (
    <small>
      Noor suggests {courses.join(" and ")} based on teaching style. Check
      credentials independently.
    </small>
  ) : (
    <Action
      className="under"
      run={async () => set((await api("/admin/fit/" + id)).suggestions)}
    >
      Check course fit with AI
    </Action>
  );
}
function Admin({ page, admin, refresh }) {
  const { notify } = useApp();
  if (page === "users")
    return (
      <>
        <h2>People & applications</h2>
        {admin.users.map((u) => (
          <article className="panel pad stack" key={u._id}>
            <div className="between">
              <h3>{u.name}</h3>
              <span className="tag">
                {u.role} {u.status}
              </span>
            </div>
            <small>{u.email}</small>
            {u.role === "tutor" && (
              <>
                <p>
                  {u.qualification} · {u.years} years
                </p>
                <span>{u.bio}</span>
                <strong>{u.courses.join(", ")}</strong>
                <Fit id={u._id} />
                <div className="row">
                  {["approved", "rejected", "pending"]
                    .filter((a) => a !== u.status)
                    .map((status) => (
                      <Action
                        className="choice"
                        key={status}
                        run={async () => {
                          await api(
                            "/admin/tutors/" + u._id,
                            { status },
                            "PATCH",
                          );
                          refresh();
                        }}
                      >
                        {status === "approved"
                          ? "Approve"
                          : status === "pending"
                            ? "Return to review"
                            : "Reject"}
                      </Action>
                    ))}
                </div>
              </>
            )}
          </article>
        ))}
      </>
    );
  return (
    <>
      <h2>Automation</h2>
      <section className="panel pad stack">
        <h3>Configuration</h3>
        {Object.entries(admin.configured).map(([k, v]) => (
          <div className="between" key={k}>
            {k}
            <strong>{v ? "Configured" : "Off"}</strong>
          </div>
        ))}
      </section>
      <div className="between">
        <h3>Recent notifications</h3>
        <button onClick={refresh} className="under">
          Refresh
        </button>
      </div>
      {!admin.jobs.length && <p>No notifications yet.</p>}
      {admin.jobs.map((j) => (
        <div className="panel pad between" key={j._id}>
          <span>
            {j.event} · {fmt(j.createdAt)}
          </span>
          <span>
            {j.status} {j.reason}
          </span>
          {j.status === "failed" && (
            <Action
              className="under"
              run={async () => {
                await api("/admin/retry", { id: j._id });
                refresh();
              }}
            >
              Retry
            </Action>
          )}
        </div>
      ))}
      <h3>Noor knowledge base</h3>
      <Form
        className="stack panel pad"
        submit={async (d, f) => {
          await api("/admin/articles", d);
          refresh();
          f.reset();
          notify("Article saved.");
        }}
      >
        <Field
          label="Title · use the same title to replace an answer"
          name="title"
          maxLength="80"
          required
        />
        <Field rows="4" label="Answer" name="body" maxLength="800" required />
        <button className="btn">Save article</button>
      </Form>
      {admin.articles.map((a) => (
        <details key={a._id}>
          <summary>{a.title}</summary>
          <p>{a.body}</p>
        </details>
      ))}
    </>
  );
}
