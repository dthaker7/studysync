"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Slot = { day: number; hour: number };

export async function saveAvailability(formData: FormData) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: profile, error: lookupError } = await supabase.from("profiles").select("id").eq("id", userId).maybeSingle();
  if (lookupError) throw new Error(lookupError.message);
  if (!profile) redirect("/onboarding");

  let slots: Slot[] = [];
  try {
    const parsed = JSON.parse(String(formData.get("slots") ?? "[]"));
    if (!Array.isArray(parsed)) throw new Error("Invalid availability");
    slots = parsed.filter((slot) => slot && typeof slot === "object");
  } catch { throw new Error("Invalid availability. Please reload and try again."); }
  slots = [...new Map(slots
    .filter(({ day, hour }) => Number.isInteger(day) && day >= 0 && day <= 6 && Number.isInteger(hour) && hour >= 9 && hour <= 22)
    .map((slot) => [`${slot.day}-${slot.hour}`, slot])).values()];

  const { error } = await supabase.rpc("replace_study_availability", { p_slots: slots });
  if (error) throw new Error(error.message);
  redirect("/find-groups?saved=1");
}
