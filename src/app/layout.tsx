import type { Metadata, Viewport } from "next";
import { Figtree, Instrument_Serif } from "next/font/google";
import { GeistMono } from "geist/font/mono";
import { Providers } from "@/components/providers";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });
// Only the landing hero is set in this.
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const BASE_URL = "https://crew.tinobritty.in";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0d0f1c" },
    { media: "(prefers-color-scheme: light)", color: "#f3f5fc" },
  ],
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
  // Lets the floating bottom bar sit above the home indicator on iPhones.
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "Crew — Code-First Developer Hiring",
    template: "%s | Crew",
  },
  description:
    "The hiring portal that surfaces GitHub signals before resumes. Developers get hired on code, not keywords.",
  keywords: [
    "developer hiring",
    "github jobs",
    "software engineer jobs",
    "code-first hiring",
    "open source jobs",
    "developer jobs",
    "tech hiring",
    "software jobs",
    "next.js jobs",
    "typescript jobs",
  ],
  authors: [{ name: "Crew", url: BASE_URL }],
  creator: "Crew",
  publisher: "Crew",
  category: "Technology",
  applicationName: "Crew",
  generator: "Next.js",
  referrer: "origin-when-cross-origin",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: BASE_URL,
    siteName: "Crew",
    title: "Crew — Code-First Developer Hiring",
    description:
      "The hiring portal that surfaces GitHub signals before resumes. Developers get hired on code, not keywords.",
  },
  twitter: {
    card: "summary_large_image",
    site: "@crew_hire",
    creator: "@crew_hire",
    title: "Crew — Code-First Developer Hiring",
    description:
      "The hiring portal that surfaces GitHub signals before resumes.",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/manifest.json",
  alternates: {
    canonical: BASE_URL,
  },
  verification: {
    // google: "your-google-site-verification-token",
  },
};

import { auth } from "@/lib/auth";
import { AppLayout } from "@/components/layout/AppLayout";
import { Toaster } from "sonner";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <html lang="en" className={`${figtree.variable} ${instrumentSerif.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body>
        <Providers session={session}>
          <AppLayout user={session?.user ?? null}>
            {children}
          </AppLayout>
        </Providers>
        <Toaster
          position="top-center"
          toastOptions={{
            style: { background: "var(--surface)", color: "var(--text)", border: "1px solid var(--border-2)", borderRadius: 14, fontFamily: "inherit" },
          }}
        />
        <Analytics />
      </body>
    </html>
  );
}
