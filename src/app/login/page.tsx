import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function LoginPage() {
  return (
    <>
      <section className="page-header">
        <h1>Login</h1>
        <p>Use a seeded account or register a new user.</p>
      </section>
      <AuthForm mode="login" />
      <p className="muted">
        Need an account? <Link href="/register">Register</Link>
      </p>
    </>
  );
}
