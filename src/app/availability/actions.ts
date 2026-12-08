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
  try {
    const parsed = JSON.parse(String(formData.get("slots") ?? "[]"));
    if (Array.isArray(parsed)) slots = parsed;
  } catch { slots = []; }
  slots = [...new Map(slots
    .filter(({ day, hour }) => Number.isInteger(day) && day >= 0 && day <= 6 && Number.isInteger(hour) && hour >= 9 && hour <= 22)
    .map((slot) => [`${slot.day}-${slot.hour}`, slot])).values()];

  const { error: deleteError } = await supabase.from("availability_slots").delete().eq("profile_id", userId);
  if (deleteError) throw new Error(deleteError.message);
  if (slots.length) {
    const { error } = await supabase.from("availability_slots").insert(
      slots.map(({ day, hour }) => ({ profile_id: userId, day_of_week: day, start_minute: hour * 60, end_minute: (hour + 1) * 60 })),
    );
    if (error) throw new Error(error.message);
  }
  const { error: profileError } = await supabase.from("profiles").update({ onboarding_completed: true }).eq("id", userId);
  if (profileError) throw new Error(profileError.message);
  redirect("/find-groups?saved=1");
}
