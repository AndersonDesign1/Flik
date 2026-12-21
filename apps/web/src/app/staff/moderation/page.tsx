import { FlagIcon as Flag } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

/**
 * Products go live as soon as sellers publish them, so there is nothing
 * waiting on a review yet. This page says so rather than showing samples.
 */
export default function StaffModerationPage() {
  return (
    <EmptyState
      action={
        <Button asChild className="min-h-11 sm:min-h-9" variant="quiet">
          <Link href="/staff/products">See all products</Link>
        </Button>
      }
      description="Products go live as soon as sellers publish them, so nothing waits for a review yet. You can still check every product from the Products page."
      icon={Flag}
      title="Nothing to review"
    />
  );
}
