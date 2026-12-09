import { NextResponse } from "next/server";
import { listCourseGroups } from "@/lib/study-groups";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const db = await createClient();
  const { data: claims } = await db.auth.getClaims();
  const user = claims?.claims?.sub;
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const course = new URL(request.url).searchParams.get("course");
  const { data: enrollments, error } = await db.from("course_enrollments").select("course_id").eq("profile_id", user);
  if (error) return NextResponse.json({ error: "Unable to load courses" }, { status: 500 });
  const ids = (enrollments ?? []).map(e => e.course_id);
  if (course && !ids.includes(course)) return NextResponse.json({ error: "Course not enrolled" }, { status: 403 });
  if (!ids.length) return NextResponse.json({ groups: [] });
  const { data: groups, error: groupError } = await listCourseGroups(db, course ? [course] : ids);
  if (groupError) return NextResponse.json({ error: "Unable to load groups" }, { status: 500 });
  return NextResponse.json({ groups: groups ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}

import { mutation } from "@/lib/api-mutation";
import { createStudyGroup } from "@/lib/study-workflows";
export async function POST(request:Request){return mutation(request,createStudyGroup,201);}
