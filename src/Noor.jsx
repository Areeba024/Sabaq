import React, { useState, useEffect, useRef } from "react";

import { X, Sparkles, ArrowRight, Send } from "lucide-react";
import { useApp, api, Form, Action, Photo } from "./lib";
import { Booking } from "./Booking";

import { Eyes } from "./Motion";
export function Noor() {
  const { chat, user } = useApp();
  const [open, toggle] = useState(false),
    [log, set] = useState([]),
    [selected, pick] = useState(null),
    [busy, wait] = useState(false);
  const ref = useRef(),
    trigger = useRef(),
    panel = useRef();
  function dismiss() {
    toggle(false);
    trigger.current?.focus();
  }
  useEffect(() => {
    if (open)
      (
        panel.current?.querySelector("input[name=text]") ||
        panel.current?.querySelector("button")
      )?.focus({ preventScroll: true });
  }, [open, !!selected]);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [log, open, busy]);
  useEffect(() => {
    if (!chat || document.getElementById("chatwoot")) return;
    window.chatwootSettings = { hideMessageBubble: true };
    const s = document.createElement("script");
    s.id = "chatwoot";
    s.src = chat.url + "/packs/js/sdk.js";
    s.onload = () =>
      window.chatwootSDK?.run({ websiteToken: chat.token, baseUrl: chat.url });
    document.head.append(s);
  }, [chat]);
  async function ask(text) {
    if (!text.trim() || busy) return;
    wait(true);
    set((v) => [...v, { me: true, text }]);
    try {
      const reply = await api("/ask", { text });
      set((v) => [...v, reply]);
    } catch (e) {
      set((v) => [...v, { text: e.message }]);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      {open && (
        <aside
          ref={panel}
          onKeyDown={(e) => {
            if (e.key === "Escape") dismiss();
          }}
          className="noor panel"
          aria-label="Noor assistant"
        >
          <div className="between chathead">
            <b>
              <Sparkles /> Noor · Sabaq AI
            </b>
            <button aria-label="Close chat" onClick={dismiss}>
              <X />
            </button>
          </div>
          {selected ? (
            <div className="scroll stack">
              <button className="under" onClick={() => pick(null)}>
                Back to conversation
              </button>
              <strong>{selected.name}</strong>
              <Booking
                t={selected}
                refresh={async () => {
                  try {
                    pick(await api("/tutors/" + selected._id));
                  } catch {
                    pick(null);
                  }
                }}
              />
            </div>
          ) : (
            <>
              <div className="log scroll" ref={ref} aria-live="polite">
                <div className="bubble">
                  Assalamu alaikum! I’m Noor. Tell me who’s learning and when
                  you’re free, or ask about Sabaq.
                </div>
                {log.map((m, i) => (
                  <div key={i} className={"bubble " + (m.me ? "mine" : "")}>
                    {m.text}
                    {m.source && <small>Source · {m.source}</small>}
                    {m.tutors?.map((t) => (
                      <button
                        className="mini"
                        key={t._id}
                        onClick={() => pick(t)}
                      >
                        <Photo t={t} />
                        {t.name}
                        {(t.demoProfile||t.sample) && " (Fictional demo / stock photo)"}
                        <ArrowRight size={16} />
                      </button>
                    ))}
                  </div>
                ))}
                {busy && <small>Looking that up…</small>}
              </div>
              {!log.length && (
                <div className="row suggestions">
                  {["Find a Tajweed tutor", "Trial fees", "Reschedule"].map(
                    (s) => (
                      <button className="choice" key={s} onClick={() => ask(s)}>
                        {s}
                      </button>
                    ),
                  )}
                </div>
              )}
              <Form
                className="inline chatinput"
                submit={async (d, f) => {
                  f.reset();
                  await ask(d.text);
                }}
              >
                <input
                  aria-label="Ask Noor"
                  name="text"
                  maxLength="300"
                  required
                  placeholder="Ask Noor…"
                />
                <button aria-label="Send to Noor" disabled={busy}>
                  <Send />
                </button>
              </Form>
              {chat && (
                <Action
                  className="under support"
                  run={() => {
                    if (!window.$chatwoot)
                      throw Error("Support is offline. Try again soon.");
                    toggle(false);
                    window.$chatwoot.toggle("open");
                  }}
                >
                  Talk to support
                </Action>
              )}
            </>
          )}
        </aside>
      )}
      <button
        ref={trigger}
        className="chatbtn"
        aria-label="Ask Noor"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        {open ? (
          <X />
        ) : (
          <>
            <Eyes />
            <span>Ask Noor</span>
          </>
        )}
      </button>
    </>
  );
}
