import { LiveOverview } from "@/components/dashboard/live/live-overview";
import { DashboardContent } from "@/components/dashboard/overview/dashboard-content";
import { getViewerDashboardMode } from "@/lib/dashboard-mode";
import { getDashboardData } from "@/lib/data";

export default async function DashboardPage() {
  if ((await getViewerDashboardMode()) === "demo") {
    return <DashboardContent data={await getDashboardData("demo")} />;
  }
  return <LiveOverview />;
}
