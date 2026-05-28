import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function RegisterPage() {
  return (
    <>
      <section className="page-header">
        <h1>Register</h1>
        <p>Create a simple JWT-backed account for the project demo.</p>
      </section>
      <AuthForm mode="register" />
      <p className="muted">
        Already have an account? <Link href="/login">Login</Link>
      </p>
    </>
  );
}
