import type { SupabaseClient } from "@supabase/supabase-js";

export async function listCourseGroups(db: SupabaseClient, courseIds: string[]) {
  return db.from("study_groups").select("id,name,description,focus,max_size,course_id").in("course_id",courseIds).order("name");
}
