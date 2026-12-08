import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { AvailabilityGrid, suggestedAvailability } from "@/components/availability-grid";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Availability" };

export default async function AvailabilityPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  const name = String(claimsData?.claims?.user_metadata?.full_name ?? claimsData?.claims?.email?.split("@")[0] ?? "Student");
  const [{ data: slots }, { data: profile }] = await Promise.all([
    supabase.from("availability_slots").select("day_of_week, start_minute").eq("profile_id", userId ?? ""),
    supabase.from("profiles").select("onboarding_completed").eq("id", userId ?? "").maybeSingle(),
  ]);
  const savedSlots = (slots ?? []).map((slot) => `${slot.day_of_week}-${Math.floor(slot.start_minute / 60)}`);
  const initialSlots = savedSlots.length || profile?.onboarding_completed ? savedSlots : suggestedAvailability;

  return <><AppHeader active="availability" name={name} /><main className="dashboard"><h1>My weekly availability</h1><p className="dashboard-lede">Click the grid to paint your free hours. Times appear in your selected time zone.</p><AvailabilityGrid initialSlots={initialSlots} /></main></>;
}
