import { AnalyticsContent } from "@/components/dashboard/analytics/analytics-content";
import { LiveAnalytics } from "@/components/dashboard/live/live-analytics";
import { getViewerDashboardMode } from "@/lib/dashboard-mode";
import { getAnalyticsData } from "@/lib/data";

export default async function AnalyticsPage() {
  if ((await getViewerDashboardMode()) === "demo") {
    return <AnalyticsContent data={await getAnalyticsData("demo")} />;
  }
  return <LiveAnalytics />;
}
