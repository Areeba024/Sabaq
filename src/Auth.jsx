import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Form, Action, Field, Link, Group, api, go, useApp } from "./lib";

import { subjects, languages } from "../shared";
export function Auth({ apply }) {
  const { user, update, demo, mail } = useApp();
  const params = new URLSearchParams(location.search);
  const [reg, set] = useState(apply || params.has("signup"));
  const [cs, select] = useState([]),
    [ls, pick] = useState([]);
  const finish = (u) => {
    update(u);
    go((u.role === "student" && params.get("next")) || "/dashboard", true);
  };
  if (user)
    return (
      <main className="page narrow">
        <Link to="/dashboard" className="btn">
          Go to dashboard
        </Link>
      </main>
    );
  return (
    <main className="page narrow stack">
      <section className="panel pad stack">
        <h2>
          {apply
            ? "Teach with Sabaq"
            : reg
              ? "Create your account"
              : "Welcome back"}
        </h2>
        <p>
          {apply
            ? "Create a private application, then upload your certificate and choose weekly times on your dashboard."
            : reg
              ? "Create an adult account for yourself or your children."
              : "Sign in to manage your lessons."}
        </p>
        <Form
          submit={async (data) => {
            if (apply) {
              if (!cs.length || !ls.length)
                throw Error("Select courses and languages.");
              Object.assign(data, {
                courses: cs,
                languages: ls,
                years: Number(data.years),
                rate: Number(data.rate),
                role: "tutor",
              });
            }
            finish(await api(reg ? "/register" : "/login", data));
          }}
        >
          {reg && (
            <Field
              label="Full name"
              name="name"
              minLength="2"
              maxLength="60"
              required
            />
          )}
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <Field
            label="Password · 8 or more characters"
            name="password"
            type="password"
            autoComplete={reg ? "new-password" : "current-password"}
            minLength="8"
            maxLength="72"
            required
          />
          {apply && (
            <>
              <Field
                label="Gender"
                name="gender"
                options={["Female", "Male"]}
              />
              <Field
                label="Private phone including country code"
                name="phone"
                type="tel"
                placeholder="+923001234567"
                required
              />
              <Field
                label="Qualifications"
                name="qualification"
                minLength="4"
                maxLength="160"
                required
              />
              <div className="two">
                <Field
                  label="Years teaching"
                  name="years"
                  type="number"
                  min="0"
                  max="70"
                  required
                />
                <Field
                  label="Hourly rate in PKR"
                  name="rate"
                  type="number"
                  min="100"
                  max="50000"
                  required
                />
              </div>
              <b>Courses</b>
              <Group list={subjects} value={cs} change={select} />
              <b>Languages</b>
              <Group list={languages} value={ls} change={pick} />
              <Field
                label="Your teaching style · 25–700 characters"
                rows="4"
                name="bio"
                minLength="25"
                maxLength="700"
                required
              />
            </>
          )}
          <button className="btn">
            {apply ? "Submit application" : reg ? "Create account" : "Log in"}{" "}
            <ArrowRight />
          </button>
        </Form>
        {mail && !reg && (
          <Link to="/forgot" className="under">
            Forgot password?
          </Link>
        )}
        {!apply && (
          <button className="under" onClick={() => set(!reg)}>
            {reg
              ? "Already registered? Log in"
              : "New to Sabaq? Create account"}
          </button>
        )}
        {demo && !apply && (
          <div className="divider stack tight">
            <small>Local demo · Try a role</small>
            <div className="row">
              {["student", "tutor", "admin"].map((role) => (
                <Action
                  key={role}
                  className="choice"
                  run={async () => finish(await api("/demo", { role }))}
                >
                  {role === "student"
                    ? "Parent"
                    : role === "tutor"
                      ? "Tutor"
                      : "Admin"}
                </Action>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
