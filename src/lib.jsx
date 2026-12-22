import React, { useState, useContext, useEffect, useRef } from "react";
import {
  ArrowRight,
  Heart,
  Search,
  LoaderCircle,
  ChevronRight,
  CalendarDays,
  Star,
} from "lucide-react";
import { fmt } from "../shared";
export const Context = React.createContext({});
export const useApp = () => useContext(Context);
export function go(path, replace = false) {
  if (!/^\/(?!\/)/.test(path) || path.includes("\\")) path = "/";
  history[replace ? "replaceState" : "pushState"](null, "", path);
  window.dispatchEvent(new Event("popstate"));
}
export function Link({ to, children, ...props }) {
  return (
    <a
      href={to}
      {...props}
      onClick={(e) => {
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          go(to);
        }
      }}
    >
      {children}
    </a>
  );
}
export async function api(path, data, method = data ? "POST" : "GET") {
  let r;
  try {
    r = await fetch("/api" + path, {
      method,
      headers: data ? { "Content-Type": "application/json" } : {},
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw Error("Connection lost. Check your network and retry.");
  }
  const value = await r
    .json()
    .catch(() => ({ error: "Server unavailable. Please try again." }));
  if (!r.ok || value.error) throw Error(value.error || "Please try again.");
  return value;
}
export function useData(path, interval = 0) {
  const [data, set] = useState(null),
    [error, fail] = useState(""),
    [n, bump] = useState(0);
  useEffect(() => {
    let active = true;
    const fetchData = () =>
      api(path)
        .then((x) => {
          if (active) {
            set(x);
            fail("");
          }
        })
        .catch((e) => active && fail(e.message));
    fetchData();
    const timer = interval && setInterval(fetchData, interval);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [path, n, interval]);
  const reload = () => bump((n) => n + 1);
  return [
    data,
    reload,
    error ? (
      <div role="alert" className="error">
        {error} <button onClick={reload}>Retry</button>
      </div>
    ) : !data ? (
      <div className="loading">
        <LoaderCircle className="spin" /> Loading…
      </div>
    ) : null,
  ];
}
export function Action({ run, children, ...props }) {
  const { notify } = useApp(),
    [busy, set] = useState(false);
  return (
    <button
      type="button"
      {...props}
      disabled={busy || props.disabled}
      onClick={async (e) => {
        set(true);
        try {
          await run(e);
        } catch (err) {
          notify(err.message, true);
        } finally {
          set(false);
        }
      }}
    >
      {busy ? <LoaderCircle className="spin" /> : children}
    </button>
  );
}
export function Form({ submit, children, className = "stack" }) {
  const [busy, set] = useState(false),
    [err, fail] = useState("");
  return (
    <form
      className={className}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        fail("");
        set(true);
        try {
          await submit(
            Object.fromEntries(new FormData(e.currentTarget)),
            e.currentTarget,
          );
        } catch (e) {
          fail(e.message);
        } finally {
          set(false);
        }
      }}
    >
      {children}
      {busy && (
        <span role="status">
          <LoaderCircle className="spin" /> Working…
        </span>
      )}
      {err && (
        <p role="alert" className="error">
          {err}
        </p>
      )}
    </form>
  );
}
export function Field({ label, options, ...props }) {
  return (
    <label>
      {label}
      {options ? (
        <select {...props}>
          {options.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      ) : props.rows ? (
        <textarea {...props} />
      ) : (
        <input {...props} />
      )}
    </label>
  );
}
export function SearchBar({ q = "", course = "" }) {
  return (
    <form
      className="search"
      onSubmit={(e) => {
        e.preventDefault();
        let p = new URLSearchParams({ q: e.target.elements.q.value.trim() });
        if (course) p.set("course", course);
        go("/tutors?" + p);
      }}
    >
      <Search />
      <input
        aria-label="Describe your tutor"
        name="q"
        maxLength="300"
        defaultValue={q}
        placeholder="Try “A female Tajweed tutor for evenings”"
      />
      <button className="btn" aria-label="Search tutors">
        <ArrowRight />
      </button>
    </form>
  );
}
export function Photo({ t, className = "" }) {
  return (
    <div className={"photo " + className} role="img" aria-label={t.name}>
      {t.photo != null ? (
        <img
          alt=""
          style={{
            left: -(t.photo % 3) * 100 + "%",
            top: -Math.floor(t.photo / 3) * 100 + "%",
          }}
          src="/tutors.png"
        />
      ) : (
        t.name.slice(0, 1)
      )}
    </div>
  );
}
export function Save({ t }) {
  const { user, update } = useApp();
  const saved = user?.saved?.includes(t._id);
  if (user && user.role !== "student") return null;
  return (
    <Action
      className="circle save"
      aria-label={saved ? "Remove bookmark" : "Save tutor"}
      aria-pressed={!!saved}
      run={async () =>
        user
          ? update(await api("/save", { id: t._id }))
          : go(
              "/login?next=" +
                encodeURIComponent(location.pathname + location.search),
            )
      }
    >
      <Heart fill={saved ? "currentColor" : "none"} />
    </Action>
  );
}
export function Card({ t }) {
  return (
    <article className="teacher panel">
      <Save t={t} />
      <Link to={"/tutor/" + t._id}>
        <div className="portrait">
          <Photo t={t} />
        </div>
        <div className="stack tight cardcopy">
          <div className="between">
            <h3>{t.name}</h3>
            {t.rating && (
              <span className="row">
                <Star size={16} fill="var(--gold)" />
                {t.rating}
              </span>
            )}
          </div>
          <strong>{t.courses.join(" · ")}</strong>
          <small>
            {t.languages.join(" / ")} · {t.years} years teaching
          </small>
          {!!t.why?.length && <small>Matches {t.why.join(", ")}</small>}
          <div className="between divider">
            <b>Rs {t.rate}/hr</b>
            <ChevronRight />
          </div>
          <small>
            <CalendarDays size={16} />{" "}
            {t.slots[0] ? fmt(t.slots[0]) + " PKT" : "No open times"}
          </small>
        </div>
      </Link>
    </article>
  );
}
export function Group({ list, value, change, label = (x) => x }) {
  return (
    <div className="row">
      {list.map((x) => (
        <button
          key={x}
          type="button"
          className="choice"
          aria-pressed={value.includes(x)}
          onClick={() =>
            change(
              value.includes(x) ? value.filter((a) => a !== x) : [...value, x],
            )
          }
        >
          {label(x)}
        </button>
      ))}
    </div>
  );
}
export function Modal({ close, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => e.target === ref.current && close()}
    >
      <div className="stack pad">
        <button onClick={close} className="circle dismiss" aria-label="Close">
          ×
        </button>
        {children}
      </div>
    </dialog>
  );
}
