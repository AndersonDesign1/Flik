import { CustomersContent } from "@/components/dashboard/customers/customers-content";
import { LiveCustomers } from "@/components/dashboard/live/live-customers";
import { getViewerDashboardMode } from "@/lib/dashboard-mode";
import { getCustomersData } from "@/lib/data";

export default async function CustomersPage() {
  if ((await getViewerDashboardMode()) === "demo") {
    return <CustomersContent data={await getCustomersData("demo")} />;
  }
  return <LiveCustomers />;
}
