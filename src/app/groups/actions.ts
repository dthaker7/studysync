"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function field(form: FormData, name: string) { return String(form.get(name) ?? "").trim(); }
function id(form: FormData, name: string) { const value = field(form, name); if (!uuid.test(value)) throw new Error("Invalid identifier"); return value; }
function fail(path: string, message: string): never { redirect(path + "?error=" + encodeURIComponent(message)); }
async function context() {
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const user = data?.claims?.sub;
  if (!user) redirect("/login");
  return { db, user };
}

export async function createGroup(form: FormData) {
  const { db, user } = await context();
  const course = id(form, "course");
  const name = field(form, "name");
  const focus = field(form, "focus");
  const size = Number(field(form, "size"));
  if (name.length < 2 || name.length > 80 || !["homework_help","exam_review","project_discussion"].includes(focus) || !Number.isInteger(size) || size < 2 || size > 12) fail("/find-groups", "Please enter valid group details.");
  const { data: enrollment, error: enrollmentError } = await db.from("course_enrollments").select("course_id").eq("profile_id", user).eq("course_id", course).maybeSingle();
  if (enrollmentError || !enrollment) fail("/find-groups", "Enroll in this course before creating a group.");
  const { data, error } = await db.from("study_groups").insert({ course_id: course, organizer_id: user, name, focus, description: field(form,"description").slice(0,2000), max_size: size }).select("id").single();
  if (error || !data) fail("/find-groups", "Could not create your group.");
  redirect("/groups/" + data.id + "?success=created");
}

export async function setJoinRequest(form: FormData) {
  const { db } = await context();
  const group = id(form, "group");
  const path = "/groups/" + group;
  const { error } = await db.rpc("set_study_request", { p_group: group, p_cancel: field(form,"cancel") === "true" });
  if (error) fail(path, "Could not change request. Check group capacity and course enrollment.");
  redirect(path + "?success=" + (field(form,"cancel") === "true" ? "cancelled" : "requested"));
}
export async function decideJoinRequest(form: FormData) {
  const { db } = await context();
  const group = id(form, "group");
  const path = "/groups/" + group;
  const { error } = await db.rpc("decide_study_request", { p_request: id(form,"request"), p_approve: field(form,"approve") === "true" });
  if (error) fail(path, "Could not decide request. It may no longer be pending or the group may be full.");
  redirect(path + "?success=" + (field(form,"approve") === "true" ? "approved" : "declined"));
}

export async function proposeSession(form: FormData) {
  const { db, user } = await context();
  const group = id(form,"group");
  const path = "/groups/" + group;
  const title = field(form,"title");
  const start = Date.parse(field(form,"start"));
  const duration = Number(field(form,"duration"));
  const url = field(form,"url");
  if (title.length < 2 || title.length > 120 || !Number.isFinite(start) || start <= Date.now() || ![30,60,90,120].includes(duration)) fail(path,"Enter a valid future session time and title.");
  if (url) {
    let valid = false;
    try { const parsed = new URL(url); valid = parsed.protocol === "https:" || parsed.protocol === "http:"; } catch { /* invalid URL */ }
    if (!valid) fail(path,"Enter a valid meeting URL.");
  }
  const { data: shared, error: sharedError } = await db.rpc("study_shared_times", { p_group: group });
  const sharedTimes = new Set((shared ?? []).map((slot: { starts_at: string }) => Date.parse(slot.starts_at)));
  if (sharedError || !Array.from({ length: duration / 30 }, (_, i) => start + i * 1800000).every(t => sharedTimes.has(t))) fail(path, "Choose a time and duration when everyone is free.");
  const { error } = await db.from("sessions").insert({ group_id: group, created_by: user, title, starts_at: new Date(start).toISOString(), ends_at: new Date(start + duration*60000).toISOString(), meeting_url: url || null, agenda: field(form,"agenda").slice(0,2000) });
  if (error) fail(path,"Could not schedule session. Only members may schedule.");
  redirect(path + "?success=" + ("scheduled"));
}

export async function saveRsvp(form: FormData) {
  const { db, user } = await context();
  const group = id(form,"group");
  const session = id(form,"session");
  const path = "/groups/" + group;
  const response = field(form,"response");
  if (!["going","maybe","cant_go"].includes(response)) fail(path,"Invalid RSVP.");
  const { data: existing, error: check } = await db.from("sessions").select("id").eq("id",session).eq("group_id",group).maybeSingle();
  if (check || !existing) fail(path,"Session not found.");
  const { error } = await db.from("session_rsvps").upsert({session_id:session,profile_id:user,response,updated_at:new Date().toISOString()});
  if (error) fail(path,"Could not save RSVP.");
  redirect(path + "?success=" + ("rsvp"));
}
