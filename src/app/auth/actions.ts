"use server";

import { redirect } from "next/navigation";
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
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
    },
  });

  if (error) return { message: error.message };
  if (data.session) redirect("/onboarding");
  return { success: true, message: "Your account was created. Log in to continue." };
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
