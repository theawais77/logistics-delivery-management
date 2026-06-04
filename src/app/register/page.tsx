import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { AuthBrandPanel } from "@/components/auth-brand-panel";

export default function RegisterPage() {
  return (
    <div className="auth-split">
      <AuthBrandPanel />
      <div className="auth-panel">
        <div className="auth-form-head">
          <h1>Create account</h1>
          <p className="muted">Join the logistics platform in seconds.</p>
        </div>
        <AuthForm mode="register" />
        <p className="muted auth-switch">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
