import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <main className="auth-shell">
      <div className="auth-top"><Logo /><br /><Link className="auth-back" href="/">← Back to home</Link></div>
      <section className="auth-card">
        <h1>Welcome back</h1>
        <p>Log in to see your groups and upcoming sessions.</p>
        <AuthForm mode="login" />
      </section>
    </main>
  );
}
