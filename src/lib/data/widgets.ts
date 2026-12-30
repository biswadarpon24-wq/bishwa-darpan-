import { createPublicClient } from "@/lib/supabase/public";
import { toBnDigits } from "@/lib/bangla";

// উইজেট বোর্ড: সম্পাদক অ্যাডমিন থেকে যা লেখেন
export type WidgetBoard = {
  show_prayer: boolean;
  prayer_label: string;
  prayer_lat: number;
  prayer_lng: number;
  prayer_method: number;
  prayer_school: number;
  usd_text: string;
  weather_text: string;
  cricket_text: string;
};

export const defaultBoard: WidgetBoard = {
  show_prayer: true,
  prayer_label: "ঢাকা",
  prayer_lat: 23.8103,
  prayer_lng: 90.4125,
  prayer_method: 1,
  prayer_school: 1,
  usd_text: "",
  weather_text: "",
  cricket_text: "",
};

export async function getWidgetBoard(): Promise<WidgetBoard> {
  try {
    const { data } = await createPublicClient()
      .from("settings")
      .select("value")
      .eq("key", "widgets")
      .maybeSingle();
    const v = (data?.value ?? {}) as Partial<WidgetBoard>;
    return {
      show_prayer: v.show_prayer ?? defaultBoard.show_prayer,
      prayer_label: v.prayer_label || defaultBoard.prayer_label,
      prayer_lat: Number.isFinite(Number(v.prayer_lat)) ? Number(v.prayer_lat) : defaultBoard.prayer_lat,
      prayer_lng: Number.isFinite(Number(v.prayer_lng)) ? Number(v.prayer_lng) : defaultBoard.prayer_lng,
      prayer_method: Number.isInteger(Number(v.prayer_method)) ? Number(v.prayer_method) : defaultBoard.prayer_method,
      prayer_school: Number(v.prayer_school) === 0 ? 0 : 1,
      usd_text: v.usd_text ?? "",
      weather_text: v.weather_text ?? "",
      cricket_text: v.cricket_text ?? "",
    };
  } catch {
    return defaultBoard;
  }
}

export type PrayerTimes = { name: string; time: string }[];

function to12Hour(value: string): string {
  const match = value.match(/(\d{1,2}):(\d{2})/);
  if (!match) return value;
  const hour = Number(match[1]);
  const minute = match[2];
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${toBnDigits(h12)}:${toBnDigits(minute)} ${hour < 12 ? "পূর্বাহ্ণ" : "অপরাহ্ণ"}`;
}

// নামাজের সময়: AlAdhan API (বিনামূল্যে, চাবি লাগে না), ঘণ্টায় একবার ক্যাশ হয়
export async function getPrayerTimes(board: WidgetBoard): Promise<PrayerTimes | null> {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).formatToParts(new Date());
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    const date = `${get("day")}-${get("month")}-${get("year")}`;

    const url =
      `https://api.aladhan.com/v1/timings/${date}?latitude=${board.prayer_lat}&longitude=${board.prayer_lng}` +
      `&method=${board.prayer_method}&school=${board.prayer_school}&timezonestring=Asia/Dhaka`;
    const response = await fetch(url, { next: { revalidate: 3600 } });
    if (!response.ok) return null;
    const json = (await response.json()) as { data?: { timings?: Record<string, string> } };
    const t = json.data?.timings;
    if (!t) return null;

    return [
      { name: "ফজর", time: to12Hour(t.Fajr) },
      { name: "সূর্যোদয়", time: to12Hour(t.Sunrise) },
      { name: "জোহর", time: to12Hour(t.Dhuhr) },
      { name: "আসর", time: to12Hour(t.Asr) },
      { name: "মাগরিব", time: to12Hour(t.Maghrib) },
      { name: "এশা", time: to12Hour(t.Isha) },
    ];
  } catch {
    return null;
  }
}
