import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { ImpersonationBanner } from "@/components/auth/impersonation-banner";
import { DevTools } from "@/components/dev/dev-tools";
import { ConvexClientProvider } from "@/components/providers/convex-provider";
import { Toaster } from "@/components/ui/sonner";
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
  title: "Flik | The fastest way to sell digital goods",
  description:
    "The creator-friendly platform for selling digital products, memberships, and services.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} antialiased`}
        suppressHydrationWarning
      >
        <ConvexClientProvider>
          <ImpersonationBanner />
          <NuqsAdapter>
            {children}
            <DevTools />
          </NuqsAdapter>
        </ConvexClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
