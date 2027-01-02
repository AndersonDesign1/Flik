import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { ImpersonationBanner } from "@/components/auth/impersonation-banner";
import { DevTools } from "@/components/dev/dev-tools";
import { ConvexClientProvider } from "@/components/providers/convex-provider";
import { MotionProvider } from "@/components/providers/motion-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { designThemeScript } from "@/lib/design-theme";
import { cn } from "@/lib/utils";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Display face for storefront and marketing headings only (see docs/design-system).
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "Flik · Sell your digital products in a Flik",
  description:
    "Sell templates, courses, presets and merch from your own store. Free to start, and you pay a fee only when you make a sale.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The /design page may add the dark class before React loads.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Runs as the page is read, before the first paint. The text is a
            constant from design-theme.ts, never user input. */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: constant script, no user input
          dangerouslySetInnerHTML={{ __html: designThemeScript }}
        />
      </head>
      <body
        className={cn(
          geistSans.variable,
          geistMono.variable,
          bricolage.variable,
          "antialiased"
        )}
        suppressHydrationWarning
      >
        <MotionProvider>
          <ConvexClientProvider>
            <ImpersonationBanner />
            <NuqsAdapter>
              <TooltipProvider>
                {children}
                <DevTools />
              </TooltipProvider>
            </NuqsAdapter>
          </ConvexClientProvider>
          <Toaster />
        </MotionProvider>
      </body>
    </html>
  );
}
