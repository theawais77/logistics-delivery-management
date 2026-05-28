"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  mode: "login" | "register";
};

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const payload =
      mode === "register"
        ? {
            fullName: String(form.get("fullName")),
            email: String(form.get("email")),
            password: String(form.get("password")),
            role: String(form.get("role"))
          }
        : {
            email: String(form.get("email")),
            password: String(form.get("password"))
          };

    const response = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const body = (await response.json()) as { error?: string };
      setError(body.error ?? "Request failed.");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form className="form" onSubmit={submit}>
      {mode === "register" && (
        <>
          <label>
            Full name
            <input name="fullName" required />
          </label>
          <label>
            Role
            <select name="role" defaultValue="customer">
              <option value="customer">Customer</option>
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
              <option value="driver">Driver</option>
            </select>
          </label>
        </>
      )}
      <label>
        Email
        <input name="email" type="email" required />
      </label>
      <label>
        Password
        <input name="password" type="password" required minLength={6} />
      </label>
      {error && <p className="notice error">{error}</p>}
      <button type="submit">{mode === "login" ? "Login" : "Register"}</button>
      <p className="muted">Seed users use the password `password` after you run `npm run db:seed`.</p>
    </form>
  );
}
