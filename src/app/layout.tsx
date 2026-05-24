import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Providers } from "@/components/providers";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const BASE_URL = "https://crew.tinobritty.me";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#060a14" },
    { media: "(prefers-color-scheme: light)", color: "#2563eb" },
  ],
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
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
    images: [
      {
        url: "/ogImage.png",
        width: 1200,
        height: 630,
        alt: "Crew — Code-First Developer Hiring",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@crew_hire",
    creator: "@crew_hire",
    title: "Crew — Code-First Developer Hiring",
    description:
      "The hiring portal that surfaces GitHub signals before resumes.",
    images: ["/ogImage.png"],
  },
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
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
import { Navbar } from "@/components/layout/Navbar";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body className="antialiased flex flex-col h-[100dvh] overflow-hidden bg-[var(--bg)] text-[var(--text)]">
        <Providers>
          <Navbar session={session} />
          <main className="flex-1 overflow-y-auto pt-0 relative mt-16">
            {children}
          </main>
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
