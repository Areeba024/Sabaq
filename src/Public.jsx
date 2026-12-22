import React, { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Check,
  BookOpen,
  CalendarDays,
  Globe,
  ShieldCheck,
  Heart,
  Clock,
  RotateCcw,
  Star,
} from "lucide-react";
import {
  Card,
  SearchBar,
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
import { courses, subjects, languages, day, clock, fmt } from "../shared";
export function Intro({ close }) {
  useEffect(() => {
    const timer = setTimeout(close, 2550);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="intro">
      <div className="eyes">
        <i />
        <i />
      </div>
      <span>Looking for a Quran tutor?</span>
      <button onClick={close}>
        Skip intro <ArrowRight />
      </button>
    </div>
  );
}
function Artwork() {
  return (
    <div
      className="art"
      aria-hidden="true"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--tilt",
          ((e.clientX - r.left) / r.width - 0.5) * 18 + "deg",
        );
      }}
      onPointerLeave={(e) =>
        e.currentTarget.style.setProperty("--tilt", "0deg")
      }
    >
      <svg className="arch" viewBox="0 0 440 600" preserveAspectRatio="none">
        <defs>
          <linearGradient id="leaf" x1="0" y1="0" x2=".15" y2="1">
            <stop stopColor="var(--sage)" />
            <stop offset=".6" stopColor="var(--pale)" />
            <stop offset="1" stopColor="var(--paper)" />
          </linearGradient>
          <pattern
            id="tiles"
            width="94"
            height="94"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M47 0 61 33 94 47 61 61 47 94 33 61 0 47 33 33ZM14 14H80V80H14ZM47 0 94 47 47 94 0 47Z"
              stroke="var(--paper)"
              strokeWidth="1.6"
              fill="none"
            />
          </pattern>
          <path
            id="window"
            d="M8 600V242C8 106 150 74 220 10C290 74 432 106 432 242V600"
          />
        </defs>
        <use
          href="#window"
          fill="url(#leaf)"
          stroke="var(--sage)"
          strokeOpacity=".38"
          strokeWidth="13"
        />
        <use href="#window" fill="url(#tiles)" opacity=".46" />
      </svg>
      <div className="hoverbook">
        <img src="/rehal.png" alt="" fetchPriority="high" />
      </div>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <i className={"spark spark" + i} key={i} />
      ))}
      <div className="ground" />
    </div>
  );
}
export function Home() {
  const [t, , state] = useData("/tutors");
  return (
    <>
      <section className="hero container">
        <div className="lead">
          <h1>
            Find your
            <br />
            Quran{" "}
            <em>
              tutor.
              <svg viewBox="0 0 260 30">
                <path
                  d="M4 26 Q140 -15 256 16 Q130 -3 4 26"
                  fill="var(--gold)"
                  stroke="var(--gold)"
                  strokeWidth="3"
                />
              </svg>
            </em>
          </h1>
          <p>
            Learn to read, recite and understand the Quran with a tutor who fits
            your goals and schedule.
          </p>
          <SearchBar />
          <Link className="ai" to="/match">
            <Sparkles fill="var(--gold)" /> Match me with AI{" "}
            <ArrowRight size={18} />
          </Link>
        </div>
        <Artwork />
      </section>
      <div className="container">
        <CourseShow compact />
        <section className="section stack">
          <div className="between">
            <h2>Meet your tutors</h2>
            <Link to="/tutors" className="under">
              See all tutors <ArrowRight />
            </Link>
          </div>
          {state || (
            <div className="grid">
              {t.slice(0, 3).map((x) => (
                <Card key={x._id} t={x} />
              ))}
            </div>
          )}
        </section>
        <section className="how section">
          <h2>
            From your first search
            <br />
            to your first lesson.
          </h2>
          <div>
            {[
              [
                "01",
                "Tell us what you need",
                "Describe your goals, preferred language and best time to learn.",
              ],
              [
                "02",
                "Get to know your tutor",
                "Compare teaching styles, experience and hourly rates.",
              ],
              [
                "03",
                "Book a free trial",
                "Choose a 30-minute slot and agree on a meeting link in Messages.",
              ],
            ].map(([i, n, d]) => (
              <div className="step" key={i}>
                <em>{i}</em>
                <div>
                  <h3>{n}</h3>
                  <p>{d}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
export function CourseShow({ compact = false }) {
  const [idx, set] = useState(0),
    start = useRef(null);
  const [name, heading, desc] = courses[idx];
  const move = (n) => set((idx + n + courses.length) % courses.length);
  return (
    <section
      style={{ "--tone": "var(--course" + idx + ")" }}
      className={"showcase " + (compact ? "compact" : "full")}
    >
      <div className="showcopy">
        <div className="kicker">
          <BookOpen />{" "}
          {compact ? "Explore courses" : "Course " + (idx + 1) + " of 5"}
        </div>
        <div className="stack reveal" key={idx}>
          <h2>{name}</h2>
          <h3>{heading}</h3>
          <p>{desc}</p>
          <Link
            className="btn"
            to={"/tutors?course=" + encodeURIComponent(name)}
          >
            Find {name} tutors <ArrowRight />
          </Link>
        </div>
        {compact && (
          <Link className="under" to="/courses">
            Explore all courses
          </Link>
        )}
      </div>
      <div
        className="shelf"
        onTouchStart={(e) => (start.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const delta = e.changedTouches[0].clientX - start.current;
          if (Math.abs(delta) > 40) move(delta > 0 ? -1 : 1);
        }}
      >
        <div className="books">
          {courses.map(([label, , , ar], i) => {
            const offset = ((i - idx + 7) % 5) - 2;
            return (
              <button
                key={label}
                aria-label={label}
                aria-pressed={i === idx}
                onClick={() => set(i)}
                className={"book cover" + i}
                style={{
                  "--pos": offset,
                  "--distance": Math.abs(offset),
                  zIndex: 4 - Math.abs(offset),
                }}
              >
                <i>✧</i>
                <span lang="ar">{ar}</span>
                {label}
                <i>✧</i>
              </button>
            );
          })}
        </div>
        <div className="row controls">
          <button
            className="circle"
            aria-label="Previous course"
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </button>
          <span>0{idx + 1} / 05</span>
          <button
            className="circle"
            aria-label="Next course"
            onClick={() => move(1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
    </section>
  );
}
export function Courses() {
  return (
    <main className="container page stack">
      <h1>Explore courses</h1>
      <CourseShow />
    </main>
  );
}
export function Tutors() {
  const params = new URLSearchParams(location.search),
    q = params.get("q") || "";
  const { user } = useApp();
  const [list, reload, state] = useData("/tutors?q=" + encodeURIComponent(q));
  const [filters, set] = useState({
    course: params.get("course") || "",
    gender: params.get("gender") || "",
    language: params.get("language") || "",
    time: params.get("time") || "",
    sort: "Best match",
  });
  const [only, save] = useState(params.has("saved"));
  const { course, gender, language, time, sort } = filters;
  const results = (list || []).filter(
    (t) =>
      (!only || user?.saved.includes(t._id)) &&
      (!course || t.courses.includes(course)) &&
      (!gender || t.gender === gender) &&
      (!language || t.languages.includes(language)) &&
      (!time ||
        t.hours.some((h) =>
          time === "Morning"
            ? h < 12
            : time === "Evening"
              ? h >= 17
              : h >= 12 && h < 17,
        )),
  );
  if (sort === "Lowest price") results.sort((a, b) => a.rate - b.rate);
  if (sort === "Most experience") results.sort((a, b) => b.years - a.years);
  return (
    <main className="container page stack">
      <h1>Find a Quran tutor</h1>
      <SearchBar q={q} course={course} />
      <div className="filters">
        {Object.entries({
          course: subjects,
          gender: ["Male", "Female"],
          language: languages,
          time: ["Morning", "Afternoon", "Evening"],
          sort: ["Best match", "Lowest price", "Most experience"],
        }).map(([key, values]) => (
          <label key={key}>
            {key}
            <select
              value={filters[key]}
              onChange={(e) => set({ ...filters, [key]: e.target.value })}
            >
              {key !== "sort" && <option value="">Any</option>}
              {values.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="between">
        <strong>
          {results.length} {results.length === 1 ? "tutor" : "tutors"}{" "}
          {q ? "· Ranked by AI" : ""}
        </strong>
        <div className="row">
          {user?.role === "student" && (
            <button
              className="choice"
              aria-pressed={only}
              onClick={() => save(!only)}
            >
              <Heart size={16} /> Saved
            </button>
          )}
          <button
            className="under"
            onClick={() => {
              set({
                course: "",
                gender: "",
                time: "",
                language: "",
                sort: "Best match",
              });
              save(false);
              go("/tutors");
            }}
          >
            Clear all
          </button>
        </div>
      </div>
      {state ||
        (!results.length ? (
          <p className="panel pad">
            No tutors match these filters. Try another time or language.
          </p>
        ) : (
          <div className="grid">
            {results.map((t) => (
              <Card t={t} key={t._id} />
            ))}
          </div>
        ))}
    </main>
  );
}
export function Match() {
  const [a, set] = useState([]),
    step = a.length;
  const items = [
    ["Who is learning?", ["My child", "I’m an adult", "A teenager"]],
    ["What would you like to learn?", subjects],
    ["Which language do you prefer?", languages],
    ["When are you free?", ["Morning", "Afternoon", "Evening"]],
    ["Any tutor preference?", ["Female", "Male", "No preference"]],
  ];
  const [question, options] = items[step];
  function pick(x) {
    if (step !== 4) return set([...a, x]);
    const [who, course, language, time] = a;
    go(
      "/tutors?" +
        new URLSearchParams({
          q: [who, course, language, time, x].join(" · "),
          course,
          language,
          time,
          gender: x === "No preference" ? "" : x,
        }),
    );
  }
  return (
    <main className="narrow page">
      <section className="panel stack pad match">
        <div className="between">
          <Sparkles />
          Step {step + 1} of 5
        </div>
        <progress value={step + 1} max="5" />
        <div className="stack reveal" key={step}>
          <h2>{question}</h2>
          {options.map((o) => (
            <button className="option between" onClick={() => pick(o)} key={o}>
              {o}
              <ChevronRight />
            </button>
          ))}
        </div>
        {step > 0 && (
          <button onClick={() => set(a.slice(0, -1))}>
            <ArrowLeft /> Back
          </button>
        )}
      </section>
    </main>
  );
}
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
              <ShieldCheck /> Approved tutor {t.sample ? "· Demo" : ""}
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
            <h3>Next opening</h3>
            <p>
              {t.slots.length
                ? fmt(t.slots[0]) + " PKT"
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
  const [date, choose] = useState(""),
    [start, pick] = useState(""),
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
          return go("/login?next=" + encodeURIComponent("/book/" + t._id));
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
      <p>30 minutes online · Pakistan time (PKT)</p>
      {!lesson && (
        <>
          <Field label="Course" options={t.courses} name="course" />
          {user && (
            <Field
              label="Learner"
              name="learner"
              options={[user.name, ...user.children]}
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
