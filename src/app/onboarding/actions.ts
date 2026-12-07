"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function saveProfile(formData: FormData) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");

  const courseCodes = formData.getAll("courses").map(String);
  const studyStyles = formData.getAll("studyStyles").map(String);
  const preferredGroupSize = String(formData.get("groupSize") ?? "4-5");
  const timezone = String(formData.get("timezone") ?? "America/Chicago");

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: userId,
    full_name: String(data.claims.user_metadata?.full_name ?? "Student"),
    timezone,
    preferred_group_size: preferredGroupSize,
    study_styles: studyStyles,
    onboarding_completed: false,
  });
  if (profileError) throw new Error(profileError.message);

  const { data: courses, error: courseError } = await supabase
    .from("courses")
    .select("id, code")
    .in("code", courseCodes);
  if (courseError) throw new Error(courseError.message);

  await supabase.from("course_enrollments").delete().eq("profile_id", userId);
  if (courses?.length) {
    const { error } = await supabase.from("course_enrollments").insert(
      courses.map((course) => ({ profile_id: userId, course_id: course.id })),
    );
    if (error) throw new Error(error.message);
  }

  redirect("/availability");
}
