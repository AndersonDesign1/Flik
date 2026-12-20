import Link from "next/link";
import { FlikLogo } from "@/components/brand/flik-logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      {/* Background gradients */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="from-primary-violet-100/50 dark:from-primary-violet-900/20 absolute top-0 left-1/2 h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-gradient-to-b to-transparent blur-3xl" />
        <div className="from-secondary-magenta-100/30 dark:from-secondary-magenta-50/10 absolute right-1/4 bottom-0 h-[400px] w-[600px] rounded-full bg-gradient-to-t to-transparent blur-3xl" />
      </div>

      <Link className="text-foreground mb-8 flex items-center" href="/">
        <FlikLogo height={32} />
      </Link>

      <div className="w-full max-w-md">
        <div className="border-border bg-card shadow-primary-violet/5 rounded-2xl border p-8 shadow-lg">
          {children}
        </div>
      </div>

      <p className="text-muted-foreground mt-8 text-center text-sm">
        © {new Date().getFullYear()} Flik. All rights reserved.
      </p>
    </div>
  );
}
