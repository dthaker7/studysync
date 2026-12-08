"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type AuthState = { message?: string; success?: boolean };

function text(formData: FormData, field: string) {
  return String(formData.get(field) ?? "").trim();
}

function configurationError(): AuthState | null {
  if (isSupabaseConfigured()) return null;
  return { message: "Authentication setup is not connected yet. Add the Supabase project keys to .env.local." };
}

async function getSiteOrigin() {
  const requestOrigin = (await headers()).get("origin");
  const candidates = [requestOrigin, process.env.NEXT_PUBLIC_SITE_URL];

  for (const candidate of candidates) {
    if (!candidate) continue;

    try {
      const url = new URL(candidate);
      if (url.protocol === "http:" || url.protocol === "https:") return url.origin;
    } catch {
      // Ignore malformed configuration and try the next safe fallback.
    }
  }

  return "http://localhost:3000";
}

export async function signUp(_state: AuthState, formData: FormData): Promise<AuthState> {
  const missingConfig = configurationError();
  if (missingConfig) return missingConfig;

  const fullName = text(formData, "fullName");
  const email = text(formData, "email");
  const password = text(formData, "password");
  const confirmation = text(formData, "confirmPassword");

  if (fullName.length < 2) return { message: "Please enter your full name." };
  if (!email.includes("@")) return { message: "Please enter a valid email address." };
  if (password.length < 8) return { message: "Use at least 8 characters for your password." };
  if (password !== confirmation) return { message: "The passwords do not match." };

  const supabase = await createClient();
  const siteUrl = await getSiteOrigin();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${siteUrl}/auth/callback?next=/onboarding`,
    },
  });

  if (error) return { message: error.message };
  return { success: true, message: "Check your email to confirm your account, then continue to your profile." };
}

export async function signIn(_state: AuthState, formData: FormData): Promise<AuthState> {
  const missingConfig = configurationError();
  if (missingConfig) return missingConfig;

  const email = text(formData, "email");
  const password = text(formData, "password");
  if (!email || !password) return { message: "Enter your email and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { message: "Email or password is incorrect." };
  redirect("/dashboard");
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
