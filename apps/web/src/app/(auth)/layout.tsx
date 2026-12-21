import Link from "next/link";
import { FlikLogo } from "@/components/brand/flik-logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-canvas flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <Link className="text-foreground mb-8 flex items-center" href="/">
        <FlikLogo height={28} />
      </Link>

      <div className="w-full max-w-md">
        <div className="bg-card border-border rounded-xl border p-6 shadow-xs sm:p-8">
          {children}
        </div>
      </div>

      <p className="text-muted-foreground text-caption mt-8 text-center">
        © {new Date().getFullYear()} Flik
      </p>
    </div>
  );
}
