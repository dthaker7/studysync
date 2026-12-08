import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { GroupDiscovery } from "@/components/group-discovery";
import { demoGroups } from "@/lib/demo-groups";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Find groups" };

export default async function FindGroupsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const name = String(data?.claims?.user_metadata?.full_name ?? data?.claims?.email?.split("@")[0] ?? "Student");
  const params = await searchParams;
  return <><AppHeader active="find" name={name} /><main className="dashboard"><h1>Suggested groups</h1><p className="dashboard-lede">Ranked by how many hours you and the group are both free each week.</p><GroupDiscovery groups={demoGroups} saved={params.saved === "1"} /></main></>;
}
