"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  mode: "login" | "register";
};

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@ldm.test" },
  { label: "Staff", email: "staff@ldm.test" },
  { label: "Driver", email: "ali@ldm.test" },
  { label: "Customer", email: "customer@ldm.test" }
];

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload =
      mode === "register"
        ? {
            fullName: String(form.get("fullName")),
            email: String(form.get("email")),
            password: String(form.get("password")),
            role: String(form.get("role"))
          }
        : { email, password };

    try {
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
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("password");
  }

  return (
    <form className="form auth-card" onSubmit={submit}>
      {mode === "register" && (
        <>
          <label>
            Full name
            <input name="fullName" required placeholder="Jane Doe" />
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
        <input
          name="email"
          type="email"
          required
          placeholder="you@company.com"
          value={mode === "login" ? email : undefined}
          onChange={mode === "login" ? (e) => setEmail(e.target.value) : undefined}
        />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          required
          minLength={6}
          placeholder="********"
          value={mode === "login" ? password : undefined}
          onChange={mode === "login" ? (e) => setPassword(e.target.value) : undefined}
        />
      </label>
      {error && <p className="notice error">{error}</p>}
      <button type="submit" disabled={loading}>
        {loading ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
      </button>

      {mode === "login" && (
        <div className="demo-fill">
          <span className="muted">Quick demo login (password: <code>password</code>)</span>
          <div className="demo-fill-row">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.email}
                type="button"
                className="secondary demo-chip"
                onClick={() => fillDemo(a.email)}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
