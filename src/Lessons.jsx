import React, { useState } from "react";
import { ArrowRight, CalendarDays, Check, Sprout } from "lucide-react";
import { Form, Field, Link, api, useData, useApp, Modal } from "./lib";
import { Booking } from "./Booking";
import { fmt } from "../shared";
function ChangeTime({ lesson, done }) {
  const [t, refresh, state] = useData("/tutors/" + lesson.tutor);
  return (
    state || <Booking t={t} lesson={lesson} onDone={done} refresh={refresh} />
  );
}
export function Lessons({ rows, reload, page }) {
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
        <div className="emptyLesson pad stack">
          <h3>
            {page === "students"
              ? "No students yet"
              : page === "progress"
                ? "Your progress starts after a lesson"
                : page === "next"
                  ? "No upcoming classes"
                  : "No classes here yet"}
          </h3>
          {student ? (
            <>
              <p>Choose a teacher and a time for your first free trial.</p>
              <Link className="under" to="/tutors">
                Explore teachers <ArrowRight />
              </Link>
            </>
          ) : user.role === "tutor" ? (
            <>
              <p>
                Students appear here when they book. Keep your availability up
                to date.
              </p>
              <Link
                className="under"
                to={user.status === "approved" ? "/schedule" : "/dashboard"}
              >
                {user.status === "approved"
                  ? "Check weekly times"
                  : "Review your application"}{" "}
                <ArrowRight />
              </Link>
            </>
          ) : (
            <p>Bookings will appear here when a learner confirms a time.</p>
          )}
        </div>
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
