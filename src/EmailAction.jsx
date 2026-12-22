import React, { useState } from "react";
import { api, Form, Field, Link, useApp } from "./lib";
export function EmailAction({ mode }) {
  const { mail, user, update } = useApp();
  const [done, finish] = useState(false);
  const [token] = useState(() => location.hash.slice(1));
  const forgot = mode === "forgot",
    reset = mode === "reset";
  const title = forgot
    ? "Forgot password"
    : reset
      ? "Choose a new password"
      : "Verify your email";
  return (
    <main className="page narrow stack">
      <h2>{title}</h2>
      {!mail ? (
        <p>Email services are unavailable. Please contact support.</p>
      ) : done ? (
        <p role="status">
          {forgot
            ? "If a matching account exists, check your email for a reset link."
            : reset
              ? "Password changed. Sign in again."
              : "Email verified."}
        </p>
      ) : (
        <Form
          className="panel pad stack"
          submit={async (data) => {
            if (reset && data.next !== data.confirm)
              throw Error("The passwords do not match.");
            await api("/" + mode, forgot ? data : { token, next: data.next });
            if (reset) update(null);
            else if (user && !forgot) update((await api("/me")).user);
            history.replaceState(null, "", location.pathname);
            finish(true);
          }}
        >
          {forgot ? (
            <Field name="email" label="Account email" type="email" required />
          ) : reset ? (
            <>
              <Field
                name="next"
                type="password"
                label="New password · at least 8 characters"
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                required
              />
              <Field
                type="password"
                name="confirm"
                label="Confirm password"
                autoComplete="new-password"
                required
              />
            </>
          ) : (
            <p>Confirm that you requested this email for your Sabaq account.</p>
          )}
          <button className="btn">
            {forgot
              ? "Request reset link"
              : reset
                ? "Reset password"
                : "Confirm email"}
          </button>
        </Form>
      )}
      <Link className="under" to={user ? "/dashboard" : "/login"}>
        {user ? "Dashboard" : "Sign in"}
      </Link>
    </main>
  );
}
