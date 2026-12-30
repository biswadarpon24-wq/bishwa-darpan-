// সাইট সেটিংস (settings টেবিলের "site" সারি)
export type SiteSettings = {
  name: string;
  tagline: string;
  description: string;
  logo_path: string | null;
  footer_text: string;
  contact_email: string;
  facebook: string;
  youtube: string;
  x: string;
  instagram: string;
  tiktok: string;
  google_verification: string;
};

export const defaultSettings: SiteSettings = {
  name: "বিশ্বদর্পণ",
  tagline: "বিশ্বের প্রতিটা অধ্যায় দর্পণের পাতায়",
  description:
    "বিশ্বদর্পণ: বাংলাদেশ ও বিশ্বের সর্বশেষ খবর, রাজনীতি, অর্থনীতি, খেলা, বিনোদন ও আরও অনেক কিছু।",
  logo_path: null,
  footer_text: "",
  contact_email: "",
  facebook: "",
  youtube: "",
  x: "",
  instagram: "",
  tiktok: "",
  google_verification: "",
};

export function mergeSettings(value: unknown): SiteSettings {
  const v = (value && typeof value === "object" ? value : {}) as Partial<SiteSettings>;
  const out = { ...defaultSettings };
  (Object.keys(defaultSettings) as (keyof SiteSettings)[]).forEach((key) => {
    const incoming = v[key];
    if (key === "logo_path") {
      out.logo_path = typeof incoming === "string" && incoming ? incoming : null;
    } else if (typeof incoming === "string" && incoming !== "") {
      (out[key] as string) = incoming;
    }
  });
  return out;
}
