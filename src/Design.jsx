import React, { useState } from "react";

import { ArrowRight } from "lucide-react";
import { Brand, Link } from "./lib";

export function Design() {
  const [, setTheme] = useState("");
  return (
    <main className="page container stack">
      <h1>Sabaq design system</h1>
      <p>Quran Tutor Match</p>
      <h2>Colour & identity</h2>
      <Brand />
      <div className="grid">
        {["green", "ink", "gold", "sage", "paper", "body"].map((k) => (
          <div key={k} className="panel pad">
            <div
              className="swatch"
              style={{ background: "var(--" + k + ")" }}
            />
            {k} ·{" "}
            {getComputedStyle(document.documentElement).getPropertyValue(
              "--" + k,
            )}
          </div>
        ))}
      </div>
      <h2>
        Playfair Display <em>Italic</em>
      </h2>
      <p>
        DM Sans for text, forms and navigation. Amiri for Arabic course titles.
      </p>
      <h3>Preview a colour scheme</h3>
      <div className="row">
        {["Emerald", "Indigo", "Cedar"].map((n, i) => (
          <button
            key={n}
            className="choice"
            onClick={() =>
              setTheme(
                (document.documentElement.dataset.theme = [
                  "",
                  "indigo",
                  "cedar",
                ][i]),
              )
            }
          >
            {n}
          </button>
        ))}
      </div>
      <p>The preview applies across pages until you refresh.</p>
      <h3>Scale & motion</h3>
      <p>
        4px base · 16px gaps · 14px and 26px corners · 220ms controls · 650ms
        transitions · reduced motion supported
      </p>
      <div className="row">
        <Link to="/tutors" className="btn">
          Primary <ArrowRight />
        </Link>
        <Link className="btn outline" to="/courses">
          Secondary
        </Link>
        <span className="tag">Label</span>
        <button className="btn" disabled>
          Disabled
        </button>
      </div>
      <button
        className="under"
        onClick={() => {
          sessionStorage.removeItem("seen");
          location.assign("/");
        }}
      >
        Replay introduction
      </button>
    </main>
  );
}
