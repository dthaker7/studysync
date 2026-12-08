import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { GroupWorkspace } from "@/components/group-workspace";
import { getDemoGroup } from "@/lib/demo-groups";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Study group" };

export default async function GroupPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ member?: string; tab?: string }> }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const group = getDemoGroup(slug);
  if (!group) notFound();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const name = String(data?.claims?.user_metadata?.full_name ?? data?.claims?.email?.split("@")[0] ?? "Student");
  return <><AppHeader name={name} /><GroupWorkspace group={group} initialTab={query.tab} member={query.member === "1"} /></>;
}
