import { Review, Threshold } from "./Screening";
import React, { useState } from "react";
import { Check } from "lucide-react";
import { Form, Action, Field, api, useApp } from "./lib";

import { fmt } from "../shared";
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
export function Admin({ page, admin, refresh }) {
  const { notify } = useApp();
  if (page === "users")
    return (
      <>
        <h2>People & applications</h2>
        <Threshold value={admin.threshold} refresh={refresh} />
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
                <Review key={u.certificateId} u={u} refresh={refresh} />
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
      <h3>Transactional email</h3>
      {!admin.mailJobs.length && <p>No email events yet.</p>}
      {admin.mailJobs.map((m) => (
        <p key={m._id}>
          {m.kind} / {m.state} / attempts {m.attempts}
        </p>
      ))}
      <h3>Phone notifications</h3>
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
