import React, { useRef, useState, useEffect } from "react";

import { PenTool } from "lucide-react";
function appearance() {
  document.documentElement.dataset.theme = localStorage.theme || "emerald";
  document.documentElement.dataset.motion = localStorage.motion || "system";
}
appearance();
window.addEventListener("appearance", appearance);
export const reduced = () =>
  localStorage.motion === "reduce" ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;
export function Eyes({ roam = false }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    if (roam) return;
    function track(e) {
      if (e.pointerType !== "mouse" || reduced()) return;
      const r = el.getBoundingClientRect(),
        x = e.clientX - r.left - r.width / 2,
        y = e.clientY - r.top - r.height / 2,
        d = Math.max(70, Math.hypot(x, y));
      el.style.setProperty("--dx", (x / d) * 34 + "%");
      el.style.setProperty("--dy", (y / d) * 37 + "%");
    }
    window.addEventListener("pointermove", track);
    return () => window.removeEventListener("pointermove", track);
  }, [roam]);
  return (
    <b aria-hidden="true" className={"gaze" + (roam ? " roam" : "")} ref={ref}>
      <i />
      <i />
    </b>
  );
}
export function Loader({ search = false }) {
  const [ready, set] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => set(true), 300);
    return () => clearTimeout(id);
  }, []);
  return ready ? (
    <div role="status" className="loading turning">
      {search ? (
        <>
          <Eyes roam />
          Finding your tutor…
        </>
      ) : (
        <>
          <b>
            <img src="/mark.svg" alt="" />
          </b>
          Loading…
        </>
      )}
    </div>
  ) : null;
}
export function Pen() {
  const [on, set] = useState(() => localStorage.qalam !== "off");
  useEffect(() => {
    const sync = () => set(localStorage.qalam !== "off");
    window.addEventListener("appearance", sync);
    return () => window.removeEventListener("appearance", sync);
  }, []);
  useEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    function move(e) {
      root.classList.toggle("pen", e.pointerType === "mouse");
    }
    function dot(e) {
      if (
        e.pointerType !== "mouse" ||
        e.target.closest("input,textarea,[contenteditable]") ||
        reduced()
      )
        return;
      const el = document.createElement("i");
      el.className = "inkdot";
      el.style.left = e.clientX + "px";
      el.style.top = e.clientY + "px";
      document.body.append(el);
      setTimeout(() => el.remove(), 400);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", dot);
    return () => {
      root.classList.remove("pen");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", dot);
    };
  }, [on]);
  return (
    <button
      className="penSwitch"
      aria-pressed={on}
      onClick={() => {
        localStorage.qalam = on ? "off" : "on";
        set(!on);
      }}
    >
      <PenTool size={16} /> Qalam {on ? "on" : "off"}
    </button>
  );
}
export function useSwipe(move) {
  const x = useRef(null),
    dragged = useRef(false);
  return {
    onPointerDown(e) {
      if (!e.isPrimary || e.button !== 0) return;
      x.current = e.clientX;
      dragged.current = false;
      e.target.setPointerCapture(e.pointerId);
    },
    onPointerMove(e) {
      if (x.current === null) return;
      const d = e.clientX - x.current;
      if (Math.abs(d) > 8) dragged.current = true;
      e.currentTarget.style.setProperty(
        "--drag",
        Math.max(-60, Math.min(60, d * 0.36)) + "px",
      );
    },
    onPointerCancel(e) {
      x.current = null;
      e.currentTarget.style.removeProperty("--drag");
    },
    onPointerUp(e) {
      if (x.current === null) return;
      const d = e.clientX - x.current;
      x.current = null;
      e.currentTarget.style.removeProperty("--drag");
      if (Math.abs(d) > 32) move(d > 0 ? -1 : 1);
    },
    onClickCapture(e) {
      if (dragged.current && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    onKeyDown(e) {
      if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        move(e.key === "ArrowLeft" ? -1 : 1);
      }
    },
  };
}
