import React, { useState } from "react";
import {
  ArrowLeft,
  Sparkles,
  ChevronRight,
  BookOpen,
  Globe,
  Heart,
  Clock,
  Baby,
  UserRound,
  GraduationCap,
  Sunrise,
  Sun,
  Moon,
  Languages,
  SlidersHorizontal,
  Users,
  Feather,
  Library,
  AudioLines,
  BookMarked,
} from "lucide-react";
import { Card, Modal, SearchBar, Link, go, useApp, useData } from "./lib";
import { subjects, languages } from "../shared";

export function Tutors() {
  const params = new URLSearchParams(location.search),
    q = params.get("q") || "";
  const { user } = useApp();
  const [list, , state] = useData("/tutors?q=" + encodeURIComponent(q));
  const [filters, set] = useState({
    course: params.get("course") || "",
    gender: params.get("gender") || "",
    language: params.get("language") || "",
    time: params.get("time") || "",
    sort: params.get("sort") || "Best match",
  });
  const [drawer, toggle] = useState(false);
  const [only, save] = useState(params.has("saved"));
  const { course, gender, language, time, sort } = filters;
  const results = (list || []).filter(
    (t) =>
      (!only || user?.saved.includes(t._id)) &&
      (!course || t.courses.includes(course)) &&
      (!gender || t.gender === gender) &&
      (!language || t.languages.includes(language)) &&
      (!time ||
        t.slots.some((slot) => {
          const h = (new Date(slot).getUTCHours() + 5) % 24;
          return time === "Morning"
            ? h < 12
            : time === "Evening"
              ? h >= 17
              : h >= 12 && h < 17;
        })),
  );
  if (sort === "Lowest price") results.sort((a, b) => a.rate - b.rate);
  if (sort === "Most experience") results.sort((a, b) => b.years - a.years);

  function clear() {
    set({ course: "", gender: "", language: "", time: "", sort: "Best match" });
    save(false);
    toggle(false);
    go("/tutors");
  }
  const pills = (
    <div className="pills">
      {Object.entries({
        course: subjects,
        gender: ["Male", "Female"],
        language: languages,
        time: ["Morning", "Afternoon", "Evening"],
        sort: ["Best match", "Lowest price", "Most experience"],
      }).map(([key, values], i) => {
        const Icon = [BookOpen, Users, Globe, Clock, SlidersHorizontal][i];
        return (
          <label
            className={filters[key] && key !== "sort" ? "active" : ""}
            key={key}
          >
            <Icon size={17} />
            <select
              aria-label={key}
              value={filters[key]}
              onChange={(e) => set({ ...filters, [key]: e.target.value })}
            >
              {key !== "sort" && (
                <option value="">{key[0].toUpperCase() + key.slice(1)}</option>
              )}
              {values.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        );
      })}
    </div>
  );
  return (
    <main className="container page stack discover">
      <div className="finder stack">
        <h1>Find a Quran tutor</h1>
        <SearchBar q={q} filters={filters} />
        <div className="row examples">
          {["Tajweed in Urdu", "Hifz for beginners", "Weekend lessons"].map(
            (x) => (
              <Link
                className="choice"
                key={x}
                to={"/tutors?" + new URLSearchParams({ ...filters, q: x })}
              >
                {x}
              </Link>
            ),
          )}
        </div>
      </div>
      <div className="wideFilters">{pills}</div>
      <button
        className="btn outline mobileFilters"
        onClick={() => toggle(true)}
      >
        <SlidersHorizontal /> Filters & sort (
        {[course, gender, language, time].filter(Boolean).length})
      </button>
      {drawer && (
        <Modal close={() => toggle(false)}>
          <h2>Filters & sort</h2>
          {pills}
          <button className="btn" onClick={() => toggle(false)}>
            Show {results.length} tutors
          </button>
          <button onClick={clear}>Clear filters</button>
        </Modal>
      )}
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
          <button className="under" onClick={clear}>
            Clear all
          </button>
        </div>
      </div>
      {state ||
        (!results.length ? (
          <p className="panel pad">
            No tutors match yet. Try another time or language.{" "}
            <button className="under" onClick={clear}>
              Clear filters
            </button>
          </p>
        ) : (
          <div className="grid">
            {results.map((t) => (
              <Card
                t={{
                  ...t,
                  why: [
                    ...new Set(
                      [
                        ...(t.why || []),
                        course,
                        language,
                        gender,
                        time && time + "s",
                      ].filter(Boolean),
                    ),
                  ],
                }}
                key={t._id}
              />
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
  const icons = [
    [Baby, UserRound, GraduationCap],
    [Feather, AudioLines, BookMarked, BookOpen, Library],
    [Languages, Languages, Languages, Languages, Languages],
    [Sunrise, Sun, Moon],
    [UserRound, UserRound, Users],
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
    <main className="container page wizard">
      <section className="panel stack pad match">
        <div className="between">
          <Sparkles />
          Step {step + 1} of 5
        </div>
        <progress aria-label="Match questions" value={step + 1} max="5" />
        <div className="stack reveal" key={step}>
          <h2>{question}</h2>
          <div className="choices">
            {options.map((o, i) => {
              const Icon = icons[step][i];
              return (
                <button
                  className="option between"
                  onClick={() => pick(o)}
                  key={o}
                >
                  <span style={{ background: "var(--course" + i + ")" }}>
                    <Icon size={42} strokeWidth={1.45} />
                  </span>
                  {o}
                  <ChevronRight />
                </button>
              );
            })}
          </div>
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
