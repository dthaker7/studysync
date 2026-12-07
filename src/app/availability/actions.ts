"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Slot = { day: number; hour: number };

export async function saveAvailability(formData: FormData) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");

  let slots: Slot[] = [];
  try { slots = JSON.parse(String(formData.get("slots") ?? "[]")); } catch { slots = []; }
  await supabase.from("availability_slots").delete().eq("profile_id", userId);
  if (slots.length) {
    const { error } = await supabase.from("availability_slots").insert(
      slots.map(({ day, hour }) => ({ profile_id: userId, day_of_week: day, start_minute: hour * 60, end_minute: (hour + 1) * 60 })),
    );
    if (error) throw new Error(error.message);
  }
  await supabase.from("profiles").update({ onboarding_completed: true }).eq("id", userId);
  redirect("/find-groups");
}
