import { EmailAction } from "./EmailAction";
import { Design } from "./Design";
import { Noor } from "./Noor";
import { Help, Support, Feedback } from "./Community";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Menu, X, LogOut } from "lucide-react";
import { Brand, Context, useApp, Link, go, api, Action } from "./lib";
import { Home, Courses } from "./Public";
import { Tutors, Match } from "./Discovery";
import { Profile } from "./Booking";
import { Dashboard } from "./Account";
import { Auth } from "./Auth";
import "./theme.css";
import "./style.css";
import "./experience.css";
import { Loader, Pen, reduced, Eyes } from "./Motion";
const Intro = React.lazy(() =>
  import("./Intro").catch(() => ({ default: IntroFallback })),
);
function IntroFallback({ close }) {
  useEffect(close, []);
  return null;
}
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
  "inbox",
];
function Header() {
  const { user, logout } = useApp();
  const [open, toggle] = useState(false);
  const menu = useRef(),
    nav = useRef();
  useEffect(() => {
    if (open) nav.current.querySelector("a:not(.mobileonly)")?.focus();
  }, [open]);
  const routes = [
    ["/tutors", "Find tutors"],
    ["/courses", "Courses"],
    ["/match", "AI Match"],
    ["/teach", "Become a tutor"],
    ["/help", "Help"],
  ];
  return (
    <header
      className="header container"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          toggle(false);
          menu.current.focus();
        }
      }}
    >
      <Brand />
      <nav ref={nav} id="site-nav" className={open ? "open" : ""}>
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
          ref={menu}
          aria-controls="site-nav"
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
function Page({ path }) {
  const { user } = useApp();
  const [page, id] = path.slice(1).split("/");
  if (["reset", "verify", "forgot"].includes(page))
    return <EmailAction mode={page} />;
  if (paths.includes(page)) return user ? <Dashboard page={page} /> : <Auth />;
  if (page === "tutor" || page === "book")
    return <Profile id={id} book={page === "book"} />;
  return (
    {
      "": <Home />,
      courses: <Courses slug={id} />,
      match: <Match />,
      tutors: <Tutors />,
      login: <Auth />,
      teach: <Auth apply />,
      design: <Design />,
      help: <Help />,
      support: <Support />,
      feedback: <Feedback />,
    }[page] || (
      <main className="page narrow">
        <div className="lost">
          <Eyes /> 404
        </div>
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
      !sessionStorage.seen && location.pathname === "/" && !reduced(),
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
  if (!auth) return <Loader />;
  return (
    <Context.Provider value={{ ...auth, update, logout, notify }}>
      {intro && (
        <React.Suspense fallback={<Loader />}>
          <Intro close={close} />
        </React.Suspense>
      )}
      <div inert={intro || undefined}>
        <a className="skipLink" href="#content">
          Skip to content
        </a>
        <Header key={path} />
        <div
          key={path + auth.user?._id}
          className="route"
          id="content"
          tabIndex={-1}
        >
          <Page path={location.pathname} />
        </div>
        <footer className="container between">
          <Brand />
          <div className="row">
            <Link to="/courses">Courses</Link>
            <Link to="/teach">Become a tutor</Link>
            <Link to="/help">Help</Link>
            <Link to="/support">Support</Link>
            <Link to="/feedback">Feedback</Link>
            <Link to="/design">Design system</Link>
            <Pen />
          </div>
          <small>
            {auth.demo
              ? "Local demo · Fictional profiles"
              : "Quran Tutor Match"}{" "}
            · PKT
          </small>
        </footer>
        <Noor key={"noor" + auth.user?._id} />
      </div>
      {toast && (
        <div role="status" className={"toast " + (toast.error ? "danger" : "")}>
          {toast.message}
        </div>
      )}
    </Context.Provider>
  );
}
createRoot(document.getElementById("root")).render(<App />);
