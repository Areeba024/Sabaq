import React, { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, ArrowRight, BookOpen } from "lucide-react";
import { courses } from "../shared";
import { Link, Photo, Card, useData, go } from "./lib";
import { useSwipe, reduced } from "./Motion";

const lessons = [
  [
    "Recognise individual letters",
    "Join letters and read vowel marks",
    "Blend sounds in short words",
  ],
  [
    "Hear where sounds begin",
    "Practise elongation and nasal sounds",
    "Apply stopping rules in a passage",
  ],
  [
    "Choose a daily portion",
    "Recall verses without prompts",
    "Build a weekly revision routine",
  ],
  [
    "Read connected words",
    "Pause and restart smoothly",
    "Read a full passage aloud",
  ],
  [
    "Explore the setting of a surah",
    "Study key vocabulary",
    "Discuss themes with your teacher",
  ],
];
function Controls({ move, label, i, total }) {
  return (
    <div className="row controls">
      <button
        className="circle"
        aria-label={"Previous " + label}
        onClick={() => move(-1)}
      >
        <ChevronLeft />
      </button>
      <span>
        0{i + 1} / 0{total}
      </span>
      <button
        className="circle"
        aria-label={"Next " + label}
        onClick={() => move(1)}
      >
        <ChevronRight />
      </button>
    </div>
  );
}
export function CourseShow({ compact }) {
  const [idx, set] = useState(0),
    [opening, open] = useState(false),
    timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const [name, heading, desc] = courses[idx];
  function move(n) {
    if (!opening && !timer.current) set((i) => (i + n + 5) % 5);
  }
  const swipe = useSwipe(move);
  function read(i) {
    if (opening || timer.current) return;
    const visit = () =>
      go("/courses/" + courses[i][0].toLowerCase().replace(" ", "-"));
    if (reduced()) return visit();
    set(i);
    timer.current = setTimeout(
      () => {
        open(true);
        timer.current = setTimeout(visit, 520);
      },
      i === idx ? 0 : 560,
    );
  }
  return (
    <section
      style={{ "--tone": "var(--course" + idx + ")" }}
      className={"showcase " + (compact ? "compact" : "full")}
    >
      <div className="showcopy">
        <div className="kicker">
          <BookOpen /> Explore courses
        </div>
        <div className="stack reveal" key={idx} aria-live="polite">
          <h2>{name}</h2>
          <h3>{heading}</h3>
          <p>{desc}</p>
          <button className="btn" onClick={() => read(idx)}>
            Open course <ArrowRight />
          </button>
        </div>
        <Link
          className="under"
          to={"/tutors?course=" + encodeURIComponent(name)}
        >
          Find {name} tutors
        </Link>
      </div>
      <div className="shelf">
        <div
          className="books"
          {...swipe}
          role="group"
          aria-label="Course books"
        >
          <div className="spines" aria-hidden="true">
            {Array.from({ length: 17 }, (_, i) => (
              <i
                key={i}
                className={"cover" + (i % 5)}
                style={{ height: 82 + ((i * 7) % 16) + "%" }}
              />
            ))}
          </div>
          {courses.map(([label, , , ar], i) => {
            const offset = ((i - idx + 7) % 5) - 2;
            return (
              <button
                key={label}
                aria-label={label}
                aria-pressed={i === idx}
                onClick={() => read(i)}
                className={
                  "book cover" + i + (opening && !offset ? " opening" : "")
                }
                style={{
                  "--pos": offset,
                  "--side": Math.sign(offset),
                  "--distance": Math.abs(offset),
                  zIndex: 4 - Math.abs(offset),
                }}
              >
                <b className="leather">
                  <i>✧</i>
                  <span lang={i === 3 ? "ur" : "ar"}>{ar}</span>
                  {label}
                  <i>✧</i>
                </b>
              </button>
            );
          })}
        </div>
        <Controls move={move} label="course" i={idx} total={5} />
      </div>
    </section>
  );
}
export function CoursePage({ idx }) {
  const [list, , state] = useData("/tutors");
  const [name, heading, desc] = courses[idx];
  const tutors = list?.filter((t) => t.courses.includes(name));
  return (
    <main className="container page stack">
      <Link className="under" to="/courses">
        ← Explore courses
      </Link>
      <section
        className="syllabus"
        style={{ backgroundColor: "var(--course" + idx + ")" }}
      >
        <div className="stack">
          <h1>{name}</h1>
          <h3>{heading}</h3>
          <p>{desc}</p>
        </div>
        <div>
          {lessons[idx].map((title, i) => (
            <div className="step" key={title}>
              <em>0{i + 1}</em>
              <div>
                <strong>
                  {["Foundation", "Guided practice", "Independent practice"][i]}
                </strong>
                <p>{title}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <h2>{name} teachers</h2>
      {state ||
        (tutors.length ? (
          <div className="grid">
            {tutors.map((t) => (
              <Card t={t} key={t._id} />
            ))}
          </div>
        ) : (
          <Link to="/tutors">
            No teachers for this course yet. Browse all tutors →
          </Link>
        ))}
    </main>
  );
}
export function Teachers({ list }) {
  const [idx, set] = useState(0);
  const featured = list?.filter((t) => t.photo != null && t.photo < 4);
  const all = featured?.length >= 3 ? featured : list || [];
  const n = all.length,
    i = idx % n;
  const move = (d) => set((k) => (k + d + n) % n);
  const swipe = useSwipe(move);
  if (!n) return <p>No teachers listed yet.</p>;
  const t = all[i];
  return (
    <section
      className="cast"
      style={{ backgroundColor: "var(--course" + ((t.photo ?? i) % 5) + ")" }}
    >
      <div className="stage" {...swipe}>
        <h2>Meet your teachers</h2>
        {all.map((a, j) => {
          const d = (j - i + n) % n,
            side = d === n - 1 && n > 2 ? -1 : d;
          return (
            <button
              className={side ? "actor" : "actor center"}
              key={a._id}
              tabIndex={side > 1 ? -1 : 0}
              inert={side > 1 || undefined}
              aria-hidden={side > 1}
              aria-label={"Show " + a.name}
              style={{ "--side": side }}
              onClick={() => (side ? set(j) : go("/tutor/" + a._id))}
            >
              <Photo t={a} />
            </button>
          );
        })}
      </div>
      <div className="castInfo">
        <div key={t._id} className="reveal" aria-live="polite">
          <h3>{t.name}</h3>
          {(t.sample || t.demoProfile) && <small>Fictional demo / stock photo</small>}
          <p>{t.courses.join(" · ")}</p>
        </div>
        {n > 1 && <Controls move={move} label="teacher" i={i} total={n} />}
        <div className="row">
          <Link className="btn outline" to={"/tutor/" + t._id}>
            View profile
          </Link>
          <Link className="btn" to={"/book/" + t._id}>
            Book free trial
          </Link>
        </div>
      </div>
    </section>
  );
}
