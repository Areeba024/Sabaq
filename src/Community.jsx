import React, { useState } from "react";
import {
  ArrowRight,
  Star,
  Play,
  Headphones,
  MessageCircle,
  BookOpen,
  CheckCircle,
} from "lucide-react";
import { Form, Field, Link, useApp, useData, api } from "./lib";
import "./community.css";
const guides = [
  [
    "parent",
    "Parents",
    "Manage your family’s learning",
    "Add a learner, choose their age group and check your classes and progress.",
  ],
  [
    "teacher",
    "Teachers",
    "Plan your teaching week",
    "Set weekly availability in Pakistan time and find your students.",
  ],
  [
    "admin",
    "Admins",
    "Review a teacher application",
    "Check screening requirements, review a certificate and record your decision.",
  ],
];
function Nav() {
  return (
    <nav className="communityNav row" aria-label="Help and community">
      {[
        ["help", "Help", BookOpen],
        ["support", "Support", Headphones],
        ["feedback", "Feedback", MessageCircle],
      ].map(([key, name, Icon]) => (
        <Link
          key={key}
          to={"/" + key}
          className="choice"
          aria-current={location.pathname === "/" + key ? "page" : undefined}
        >
          <Icon size={17} />
          {name}
        </Link>
      ))}
    </nav>
  );
}
export function Help() {
  const [index, set] = useState(0);
  const [slug, role, title, desc] = guides[index];
  return (
    <main className="container page stack community">
      <Nav />
      <h1>How to use Sabaq</h1>
      <section className="guides">
        <div className="stack">
          <div className="kicker">Video guides</div>
          {guides.map(([key, name, heading], i) => (
            <button
              key={key}
              className="guide"
              aria-pressed={index === i}
              onClick={() => set(i)}
            >
              <Play size={19} />
              <span>
                <small>{name}</small>
                {heading}
              </span>
            </button>
          ))}
          <Link to="/support" className="under">
            Get support <ArrowRight />
          </Link>
        </div>
        <article className="stack" key={slug}>
          <video
            aria-label={role + " guide"}
            controls
            playsInline
            preload="metadata"
            poster={"/guides/" + slug + ".png"}
            src={"/guides/" + slug + ".webm"}
          >
            <track
              default
              kind="captions"
              srcLang="en"
              label="English"
              src={"/guides/" + slug + ".vtt"}
            />
          </video>
          <h3>{title}</h3>
          <p>{desc}</p>
        </article>
      </section>
    </main>
  );
}
const faqs = [
  [
    "How do free trials work?",
    "Each learner has one free 30-minute trial with each teacher. Cancelled trials do not count. Follow-up fees are shown on the teacher’s profile.",
  ],
  [
    "How do I book for a child?",
    "Add a child on your dashboard. Choose a teacher verified for children, then select the child’s name during booking. An adult manages messages.",
  ],
  [
    "Can I change a booking?",
    "Open My classes before the lesson starts to reschedule or cancel. All times are in Pakistan time.",
  ],
  [
    "How do I join my lesson?",
    "After booking, use Messages to agree on a meeting link with your teacher.",
  ],
  [
    "How do I get listed as a teacher?",
    "Complete your application, upload your certificate and set weekly times. Check your dashboard for screening results. Only an admin can verify a teacher for children.",
  ],
];
export function Support() {
  const { chat, user, notify } = useApp();
  const [ref, set] = useState("");
  return (
    <main className="container page stack community">
      <Nav />
      <h1>How can we help?</h1>
      <div className="supportGrid">
        <section className="stack">
          <h3>Common questions</h3>
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
          {chat ? (
            <button
              className="btn outline"
              onClick={() =>
                window.$chatwoot?.toggle
                  ? window.$chatwoot.toggle("open")
                  : notify(
                      "Chat is unavailable. Please send a support request.",
                      true,
                    )
              }
            >
              <MessageCircle /> Open live chat
            </button>
          ) : (
            <p>Live chat is offline. Send a request to the Sabaq team.</p>
          )}
        </section>
        <section className="panel pad stack">
          <h3>Contact support</h3>
          {ref ? (
            <div className="stack" role="status">
              <CheckCircle />
              <strong>Your request is in the support inbox.</strong>
              <p>Reference {ref}</p>
              <button className="under" onClick={() => set("")}>
                Send another request
              </button>
            </div>
          ) : (
            <Form
              submit={async (d) => set((await api("/support", d)).reference)}
            >
              <Field
                label="Reply email"
                type="email"
                name="email"
                required
                defaultValue={user?.email || ""}
                maxLength={200}
              />
              <Field
                label="What happened?"
                rows={5}
                name="message"
                minLength={10}
                maxLength={2000}
                required
              />
              <small>
                Only administrators can read this request. Leave out passwords
                and private documents.
              </small>
              <button className="btn">
                Send request <ArrowRight />
              </button>
            </Form>
          )}
        </section>
      </div>
    </main>
  );
}
export function Feedback() {
  const { user, notify } = useApp();
  const [data, reload, state] = useData("/feedback");
  const [rating, set] = useState(null);
  if (state) return state;
  const { mine, list } = data;
  const stars = rating ?? mine?.rating ?? 0;
  return (
    <main className="container page stack community">
      <Nav />
      <h1>Share your experience</h1>
      <div className="supportGrid">
        <section className="panel pad stack">
          <h3>Your feedback</h3>
          {!user ? (
            <Link className="btn" to="/login?next=/feedback">
              Sign in to give feedback
            </Link>
          ) : (
            <>
              {mine && (
                <small>
                  Review status · {mine.status} ·{" "}
                  {mine.consent ? "Sharing allowed" : "Private"}
                </small>
              )}
              <Form
                submit={async (d) => {
                  if (!stars) throw Error("Select a rating first.");
                  await api("/feedback", {
                    rating: stars,
                    comment: d.comment,
                    consent: !!d.consent,
                  });
                  reload();
                  notify("Feedback submitted for review.");
                }}
              >
                <fieldset>
                  <legend>Rate Sabaq</legend>
                  <div className="row stars">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button
                        key={i}
                        type="button"
                        aria-label={i + " out of 5"}
                        aria-pressed={stars === i}
                        onClick={() => set(i)}
                      >
                        <Star fill={i <= stars ? "var(--gold)" : "none"} />
                      </button>
                    ))}
                  </div>
                </fieldset>
                <Field
                  label="Comment"
                  name="comment"
                  rows={4}
                  minLength={3}
                  maxLength={800}
                  required
                  defaultValue={mine?.comment}
                />
                <label className="consent">
                  <input
                    type="checkbox"
                    name="consent"
                    defaultChecked={mine?.consent}
                  />
                  Allow my rating and comment to appear publicly without my name
                  after admin approval.
                </label>
                <small>
                  Uncheck and save to remove a published comment. Edits go back
                  for review.
                </small>
                <button className="btn">
                  {mine ? "Update feedback" : "Submit feedback"}
                </button>
              </Form>
            </>
          )}
        </section>
        <section className="stack">
          <h3>Community feedback</h3>
          {!list.length && <p>No published feedback yet.</p>}
          {list.map((x) => (
            <article key={x._id} className="panel pad stack">
              <b>★ {x.rating} / 5</b>
              <p>{x.comment}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
