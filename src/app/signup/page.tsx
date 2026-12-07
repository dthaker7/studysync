import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage() {
  return (
    <main className="auth-shell">
      <div className="auth-top"><Logo /><br /><Link className="auth-back" href="/">← Back to home</Link></div>
      <section className="auth-card">
        <h1>Create your account</h1>
        <p>Takes about 2 minutes. You&apos;ll pick courses and free times next.</p>
        <AuthForm mode="signup" />
      </section>
    </main>
  );
}
