import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { AvailabilityGrid } from "@/components/availability-grid";

export const metadata: Metadata = { title: "Availability" };

export default function AvailabilityPage() {
  return <><AppHeader active="availability" /><main className="dashboard"><h1>My weekly availability</h1><p className="dashboard-lede">Click the grid to paint your free hours. Times appear in your selected time zone.</p><AvailabilityGrid /></main></>;
}
