import type { Metadata, Viewport } from "next";
import { Noto_Sans_Bengali, Noto_Serif_Bengali } from "next/font/google";
import { siteConfig } from "@/lib/site-config";
import { getSiteSettings } from "@/lib/data/site";
import { mediaUrl } from "@/lib/media";
import "./globals.css";

const sans = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "700"],
  variable: "--font-sans-bn",
  display: "swap",
});

const serif = Noto_Serif_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "700"],
  variable: "--font-serif-bn",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: `${s.name} | ${s.tagline}`,
      template: `%s | ${s.name}`,
    },
    description: s.description,
    icons: { icon: mediaUrl(s.logo_path) ?? siteConfig.logo },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      siteName: s.name,
      title: s.name,
      description: s.description,
    },
    verification: s.google_verification ? { google: s.google_verification } : undefined,
    alternates: { types: { "application/rss+xml": "/rss.xml" } },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#b4121b",
};

// পেজ আঁকার আগেই পাঠকের পছন্দের (ডার্ক/লাইট) মোড বসিয়ে দেয়, যাতে ঝলকানি না হয়
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="bn" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
