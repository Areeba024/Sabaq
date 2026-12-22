import { Match } from "./Discovery";

import { reduced } from "./Motion";
import React from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { SearchBar, Link, useData } from "./lib";
import { subjects } from "../shared";
import { CourseShow, CoursePage, Teachers } from "./Explore";

function Artwork() {
  return (
    <div
      className="art"
      aria-hidden="true"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || reduced()) return;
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
          {state || <Teachers list={t} />}
          <Link className="under" to="/tutors">
            See all tutors <ArrowRight />
          </Link>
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
export function Courses({ slug }) {
  const idx = subjects.findIndex(
    (x) => x.toLowerCase().replace(" ", "-") === slug,
  );
  if (idx >= 0) return <CoursePage idx={idx} />;
  return (
    <main className="container page stack">
      <h1>Explore courses</h1>
      <CourseShow />
    </main>
  );
}
