import { LockKeyIcon as LockKey } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { FlikLogo } from "@/components/brand/flik-logo";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

const COPY = {
  staff: {
    title: "This page is for the Flik team",
    description:
      "Your account doesn’t have staff access. If you think it should, ask a Flik admin to add you.",
  },
  admin: {
    title: "Only Flik admins can open this",
    description:
      "Staff can use the rest of this workspace. Ask an admin if you need this page.",
  },
};

/**
 * Shown when someone signed in opens a staff or admin page their role
 * doesn't cover. Outside the staff shell it stands alone on the canvas.
 */
export function NoAccess({ area }: { area: keyof typeof COPY }) {
  const copy = COPY[area];
  const state = (
    <EmptyState
      action={
        area === "staff" ? (
          <Button asChild className="min-h-11 sm:min-h-9">
            <Link href="/workspace">Go to your dashboard</Link>
          </Button>
        ) : (
          <Button asChild className="min-h-11 sm:min-h-9" variant="quiet">
            <Link href="/staff">Back to staff overview</Link>
          </Button>
        )
      }
      className="w-full"
      description={copy.description}
      headingLevel={area === "staff" ? 1 : 2}
      icon={LockKey}
      title={copy.title}
    />
  );

  if (area === "admin") {
    return <div className="mx-auto w-full max-w-lg py-10">{state}</div>;
  }

  return (
    <main className="bg-background flex min-h-dvh flex-col items-center gap-10 px-4 py-16">
      <Link aria-label="Flik home" href="/">
        <FlikLogo />
      </Link>
      <div className="flex w-full max-w-lg flex-1 items-center">{state}</div>
    </main>
  );
}
