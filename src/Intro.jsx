import React, { useRef, useLayoutEffect } from "react";
import { gsap } from "gsap";
import { Eyes } from "./Motion";
export default function Intro({ close }) {
  const ref = useRef();
  useLayoutEffect(() => {
    sessionStorage.seen = "1";
    const ctx = gsap.context(() => {
      gsap
        .timeline({ onComplete: close })
        .from(".gaze", { scale: 0.7, opacity: 0, duration: 0.32 })
        .to(".gaze", { yPercent: -32, scale: 0.76, duration: 0.28 }, 2.32)
        .from("span", { opacity: 0, y: 18, duration: 0.26 }, 2.42)
        .to(
          ref.current,
          { clipPath: "inset(0 0 100% 0)", duration: 0.22, ease: "power4.in" },
          3.38,
        );
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <div className="intro" ref={ref}>
      <Eyes roam />
      <span>Looking for a Quran tutor?</span>
      <button onClick={close}>Skip intro →</button>
    </div>
  );
}
