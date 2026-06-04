import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { AuthBrandPanel } from "@/components/auth-brand-panel";

export default function LoginPage() {
  return (
    <div className="auth-split">
      <AuthBrandPanel />
      <div className="auth-panel">
        <div className="auth-form-head">
          <h1>Welcome back</h1>
          <p className="muted">Sign in to the logistics control center.</p>
        </div>
        <AuthForm mode="login" />
        <p className="muted auth-switch">
          Need an account? <Link href="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}
