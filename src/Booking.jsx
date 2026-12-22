import React, { useState } from "react";
import { ArrowRight, ArrowLeft, Check, Globe, Clock, Star } from "lucide-react";
import {
  Link,
  go,
  useApp,
  useData,
  Photo,
  Save,
  Form,
  Field,
  api,
} from "./lib";
import { day, clock, fmt } from "../shared";

export function Profile({ id, book }) {
  const [t, reload, state] = useData("/tutors/" + id);
  if (state) return <main className="container page">{state}</main>;
  return (
    <main className="container page stack">
      <Link to="/tutors" className="under">
        <ArrowLeft size={17} /> All tutors
      </Link>
      <div className="split">
        <aside className="panel teacher">
          <Photo t={t} />
          <Save t={t} />
          <div className="pad stack">
            <h2>{t.name}</h2>
            <span>
              {t.demoProfile || t.sample ? "Fictional demo / stock photo" : <>Listed tutor</>}
            </span>
            <span>{t.gender} </span>
            <span>
              {t.verified
                ? "Verified for adults and children"
                : (t.listing || "Unverified") + " / Adults only"}
            </span>
            <span>
              <Globe /> {t.languages.join(" · ")}
            </span>
            <span>
              <Clock /> {t.years} years teaching
            </span>
            <strong>Rs {t.rate} / hour after trial</strong>
            {!book && (
              <Link className="btn" to={"/book/" + id}>
                Book a free trial <ArrowRight />
              </Link>
            )}
          </div>
        </aside>
        {book ? (
          <Booking t={t} refresh={reload} />
        ) : (
          <div className="stack pad">
            <h2>About {t.name.split(" ")[0]}</h2>
            <h3>Teaching style</h3>
            <p>{t.bio}</p>
            <h3>Qualifications</h3>
            <p>{t.qualification}</p>
            <h3>Courses</h3>
            <div className="row">
              {t.courses.map((c) => (
                <span className="tag" key={c}>
                  {c}
                </span>
              ))}
            </div>
            <h3>Available times (PKT)</h3>
            <p>
              {t.slots.length
                ? t.slots.slice(0, 5).map((slot) => (
                    <Link
                      className="choice"
                      key={slot}
                      to={"/book/" + id + "?start=" + encodeURIComponent(slot)}
                    >
                      {fmt(slot)}
                    </Link>
                  ))
                : "No open times in the next two weeks."}
            </p>
            <h3>Learner reviews</h3>
            {!t.reviews.length && <p>No reviews yet.</p>}
            {t.reviews.map((r, i) => (
              <p key={i}>
                <Star /> {r.rating}/5 · {r.review}
              </p>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
export function Booking({ t, lesson, refresh, onDone }) {
  const { user } = useApp();
  const requested = new URLSearchParams(location.search).get("start");
  const initial = !lesson && t.slots.includes(requested) ? requested : "";
  const [date, choose] = useState(initial ? day(initial) : ""),
    [start, pick] = useState(initial),
    [done, finish] = useState(null);
  const dates = [...new Set(t.slots.map(day))];
  const selected = dates.includes(date) ? date : dates[0];
  if (done)
    return (
      <div className="panel pad stack reveal">
        <Check className="seal" />
        <h2>Trial confirmed</h2>
        <p>
          {done.learner} · {done.course} with {t.name}
        </p>
        <b>{fmt(done.start)} PKT</b>
        <small>Noor’s preparation tip</small>
        <p>{done.preparation}</p>
        <p>Arrange a meeting link with your tutor in Messages.</p>
        <Link className="btn" to="/classes">
          My classes
        </Link>
        <Link to="/messages" className="under">
          Message tutor
        </Link>
      </div>
    );
  if (user && user.role !== "student")
    return <p>Please sign in with a learner account to book a trial.</p>;
  return (
    <Form
      className="panel stack pad booking"
      submit={async (d) => {
        if (!user)
          return go(
            "/login?next=" +
              encodeURIComponent(
                "/book/" +
                  t._id +
                  (start ? "?start=" + encodeURIComponent(start) : ""),
              ),
          );
        if (!start || !t.slots.includes(start))
          throw Error("Choose an available time.");
        try {
          const b = lesson
            ? await api(
                "/lessons/" + lesson._id,
                { action: "reschedule", start },
                "PATCH",
              )
            : await api("/lessons", { ...d, tutor: t._id, start });
          if (lesson) onDone();
          else finish(b);
        } catch (e) {
          pick("");
          refresh?.();
          throw e;
        }
      }}
    >
      <h2>{lesson ? "Reschedule trial" : "Book a free trial"}</h2>
      {!lesson && (
        <p>
          One free trial per learner with each teacher. Cancelled trials do not
          count.
        </p>
      )}
      <p>30 minutes online · Pakistan time (PKT)</p>
      {!lesson && (
        <>
          {!t.verified && (
            <small>
              This teacher accepts adult learners only. Choose a verified
              teacher for a child.
            </small>
          )}
          <Field label="Course" options={t.courses} name="course" />
          {user && (
            <Field
              label="Learner"
              name="learner"
              options={[
                user.name,
                ...user.adults,
                ...(t.verified ? user.children : []),
              ]}
            />
          )}
        </>
      )}
      {!dates.length ? (
        <p>No open times. Please choose another tutor.</p>
      ) : (
        <>
          <Field
            label="Choose a day"
            options={dates}
            value={selected}
            onChange={(e) => {
              choose(e.target.value);
              pick("");
            }}
          />
          <div className="row">
            {t.slots
              .filter((s) => day(s) === selected)
              .map((s) => (
                <button
                  className="choice"
                  aria-pressed={start === s}
                  type="button"
                  onClick={() => pick(s)}
                  key={s}
                >
                  {clock(s)}
                </button>
              ))}
          </div>
          <button className="btn" disabled={user && !start}>
            {!user
              ? "Sign in to book"
              : lesson
                ? "Confirm new time"
                : "Confirm free trial"}{" "}
            <ArrowRight />
          </button>
        </>
      )}
    </Form>
  );
}
