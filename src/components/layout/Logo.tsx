import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

// লোগো: সেটিংসে আপলোড করা লোগো থাকলে সেটি, না থাকলে public/logo.png
export default function Logo({
  logoUrl,
  name,
  showName = siteConfig.showNameBesideLogo,
  size = "md",
}: {
  logoUrl?: string | null;
  name?: string;
  showName?: boolean;
  size?: "sm" | "md";
}) {
  const siteName = name || siteConfig.name;
  const src = logoUrl || siteConfig.logo;
  return (
    <Link
      href="/"
      className="flex items-center gap-3"
      aria-label={`${siteName} হোমপেজ`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`${siteName} লোগো`}
        className={size === "sm" ? "h-9 w-auto" : "h-12 w-auto sm:h-16"}
      />
      {showName && (
        <span
          className={`font-headline font-bold leading-none text-ink ${
            size === "sm" ? "text-xl" : "text-2xl sm:text-4xl"
          }`}
        >
          {siteName}
        </span>
      )}
    </Link>
  );
}
