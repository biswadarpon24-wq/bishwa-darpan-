import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/data/site";

// ফোনের হোমস্ক্রিনে অ্যাপের মতো যোগ করার জন্য (PWA)।
// আইকন লাগে: public ফোল্ডারে icon-192.png (১৯২×১৯২) ও icon-512.png (৫১২×৫১২) আপলোড করুন।
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = await getSiteSettings();
  return {
    name: s.name,
    short_name: s.name.slice(0, 12),
    description: s.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#b4121b",
    lang: "bn",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
