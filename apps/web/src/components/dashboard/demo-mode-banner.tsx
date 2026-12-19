import type { DashboardDataMode } from "@/lib/dashboard-mode";

interface DemoModeBannerProps {
  mode: DashboardDataMode;
}

export function DemoModeBanner({ mode }: DemoModeBannerProps) {
  if (mode === "demo") {
    return (
      <div className="border-primary-violet/20 bg-primary-violet-50 text-primary-violet-900 dark:border-primary-violet/30 dark:bg-primary-violet-50/10 dark:text-primary-violet-100 rounded-lg border px-3 py-2 text-xs">
        Demo workspace: this account shows seeded portfolio data.
      </div>
    );
  }

  // Live workspaces show real data, so they need no banner.
  return null;
}
