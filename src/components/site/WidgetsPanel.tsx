import { getPrayerTimes, getWidgetBoard } from "@/lib/data/widgets";

// হোমপেজের পাশের উইজেট: নামাজের সময় (স্বয়ংক্রিয়) এবং ডলারের দাম, আবহাওয়া ও ক্রিকেট (সম্পাদকের হাতে লেখা)
export default async function WidgetsPanel() {
  const board = await getWidgetBoard();
  const prayer = board.show_prayer ? await getPrayerTimes(board) : null;
  const hasManual = board.usd_text || board.weather_text || board.cricket_text;
  if (!prayer && !hasManual) return null;

  return (
    <section aria-label="তথ্য" className="space-y-4">
      {prayer && (
        <div>
          <h2 className="border-t-[3px] border-brand pt-2 text-xl font-bold">নামাজের সময় ({board.prayer_label})</h2>
          <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            {prayer.map((p) => (
              <li key={p.name} className="flex justify-between gap-2">
                <span>{p.name}</span>
                <span className="font-medium">{p.time}</span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-muted">সূত্র: AlAdhan। স্থানীয় মসজিদের সময়ের সঙ্গে সামান্য পার্থক্য হতে পারে।</p>
        </div>
      )}
      {board.usd_text && (
        <div>
          <h2 className="border-t-[3px] border-brand pt-2 text-xl font-bold">ডলারের দাম</h2>
          <p className="mt-1 whitespace-pre-line text-sm">{board.usd_text}</p>
        </div>
      )}
      {board.weather_text && (
        <div>
          <h2 className="border-t-[3px] border-brand pt-2 text-xl font-bold">আবহাওয়া</h2>
          <p className="mt-1 whitespace-pre-line text-sm">{board.weather_text}</p>
        </div>
      )}
      {board.cricket_text && (
        <div>
          <h2 className="border-t-[3px] border-brand pt-2 text-xl font-bold">ক্রিকেট</h2>
          <p className="mt-1 whitespace-pre-line text-sm">{board.cricket_text}</p>
        </div>
      )}
    </section>
  );
}
