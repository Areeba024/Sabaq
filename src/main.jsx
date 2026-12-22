import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Menu,
  X,
  Sparkles,
  ArrowRight,
  Send,
  MessageCircle,
  ArrowUpRight,
  LogOut,
} from "lucide-react";
import { Context, useApp, Link, go, api, Form, Action, Photo } from "./lib";
import {
  Home,
  Courses,
  Tutors,
  Match,
  Profile,
  Intro,
  Booking,
} from "./Public";
import { Dashboard, Auth } from "./Account";
import "./theme.css";
import "./style.css";
const paths = [
  "dashboard",
  "schedule",
  "progress",
  "students",
  "messages",
  "settings",
  "classes",
  "users",
  "automation",
];
function Brand() {
  return (
    <Link className="brand" to="/">
      <img src="/mark.svg" alt="" />
      Sabaq
    </Link>
  );
}
function Header() {
  const { user, logout } = useApp();
  const [open, toggle] = useState(false);
  const routes = [
    ["/tutors", "Find tutors"],
    ["/courses", "Courses"],
    ["/match", "AI Match"],
    ["/teach", "Become a tutor"],
  ];
  return (
    <header className="header container">
      <Brand />
      <nav className={open ? "open" : ""}>
        {!user && (
          <Link to="/login?signup" className="mobileonly">
            Get started
          </Link>
        )}
        {routes.map(([path, title]) => (
          <Link
            key={path}
            to={path}
            className={location.pathname === path ? "current" : ""}
          >
            {title}
          </Link>
        ))}
      </nav>
      <div className="row account">
        {user ? (
          <>
            <Link className="btn" to="/dashboard">
              Dashboard
            </Link>
            <Action className="logout" aria-label="Log out" run={logout}>
              <LogOut />
            </Action>
          </>
        ) : (
          <>
            <Link className="btn outline" to="/login">
              Log in
            </Link>
            <Link className="btn start" to="/login?signup">
              Get started
            </Link>
          </>
        )}
        <button
          className="hamburger"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
function Noor() {
  const { chat, user } = useApp();
  const [open, toggle] = useState(false),
    [log, set] = useState([]),
    [selected, pick] = useState(null),
    [busy, wait] = useState(false);
  const ref = useRef();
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
        <aside className="noor panel" aria-label="Noor assistant">
          <div className="between chathead">
            <b>
              <Sparkles /> Noor · Sabaq AI
            </b>
            <button aria-label="Close chat" onClick={() => toggle(false)}>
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
        className="chatbtn"
        aria-label="Ask Noor"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        {open ? (
          <X />
        ) : (
          <>
            <MessageCircle />
            <span>Ask Noor</span>
          </>
        )}
      </button>
    </>
  );
}
function Design() {
  const [, setTheme] = useState("");
  return (
    <main className="page container stack">
      <h1>Sabaq design system</h1>
      <p>Quran Tutor Match · Designed in ChatGPT Work Mode</p>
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
function Page({ path }) {
  const { user } = useApp();
  const [page, id] = path.slice(1).split("/");
  if (paths.includes(page)) return user ? <Dashboard page={page} /> : <Auth />;
  if (page === "tutor" || page === "book")
    return <Profile id={id} book={page === "book"} />;
  return (
    {
      "": <Home />,
      courses: <Courses />,
      match: <Match />,
      tutors: <Tutors />,
      login: <Auth />,
      teach: <Auth apply />,
      design: <Design />,
    }[page] || (
      <main className="page narrow">
        <h2>Page not found</h2>
        <Link className="under" to="/">
          Return home
        </Link>
      </main>
    )
  );
}
function App() {
  const [auth, set] = useState(null),
    [err, fail] = useState(""),
    [path, route] = useState(location.pathname + location.search),
    [toast, say] = useState(null),
    [intro, show] = useState(
      !sessionStorage.seen &&
        location.pathname === "/" &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  const timer = useRef();
  const close = () => {
    sessionStorage.seen = "1";
    show(false);
  };
  useEffect(() => {
    api("/me")
      .then(set)
      .catch((e) => fail(e.message));
    const handler = () => {
      route(location.pathname + location.search);
      window.scrollTo(0, 0);
      show(false);
    };
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, []);
  useEffect(() => {
    document.title =
      (location.pathname.slice(1).split("/")[0] || "Quran Tutor Match").replace(
        /^./,
        (s) => s.toUpperCase(),
      ) + " · Sabaq";
    const obs = new IntersectionObserver((items) =>
      items.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add("visible");
      }),
    );
    document
      .querySelectorAll(".section,.showcase.compact")
      .forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, [path, !!auth]);
  const notify = (message, error = false) => {
    clearTimeout(timer.current);
    say({ message, error });
    timer.current = setTimeout(() => say(null), 4000);
  };
  function update(user) {
    set((a) => ({ ...a, user }));
  }
  async function logout() {
    await api("/logout", {});
    window.$chatwoot?.reset();
    update(null);
    go("/");
  }
  if (err)
    return (
      <div className="narrow page">
        {err}{" "}
        <button className="under" onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    );
  if (!auth) return <div className="loading">Opening Sabaq…</div>;
  return (
    <Context.Provider value={{ ...auth, update, logout, notify }}>
      {intro && <Intro close={close} />}
      <div inert={intro || undefined}>
        <Header key={path} />
        <div key={path + auth.user?._id} className="route">
          <Page path={location.pathname} />
        </div>
        <footer className="container between">
          <Brand />
          <div className="row">
            <Link to="/courses">Courses</Link>
            <Link to="/teach">Become a tutor</Link>
            <Link to="/design">Design system</Link>
          </div>
          <small>
            {auth.demo
              ? "Local demo · Fictional profiles"
              : "Quran Tutor Match"}{" "}
            · PKT
          </small>
        </footer>
        <Noor key={"noor" + path + auth.user?._id} />
      </div>
      {toast && (
        <div role="status" className={"toast " + (toast.error ? "danger" : "")}>
          {toast.message}
        </div>
      )}
    </Context.Provider>
  );
}
const fonts = [
  '400 16px "DM Sans Variable"',
  '650 48px "Playfair Display Variable"',
  'italic 540 60px "Playfair Display Variable"',
  "400 24px Amiri",
];
const launch = () =>
  createRoot(document.getElementById("root")).render(<App />);
Promise.race([
  Promise.allSettled(
    fonts.map((font) =>
      document.fonts.load(font, font.endsWith("Amiri") ? "حفظ" : "Sabaq"),
    ),
  ),
  new Promise((resolve) => setTimeout(resolve, 800)),
]).then(launch);
