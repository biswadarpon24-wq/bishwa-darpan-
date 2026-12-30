import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isAdminRole } from "@/lib/roles";
import { formatBnDateTime } from "@/lib/bangla";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "অডিট লগ" };

const ACTIONS: Record<string, string> = { INSERT: "যোগ", UPDATE: "বদল", DELETE: "মুছে ফেলা" };
const TABLES: Record<string, string> = {
  articles: "খবর",
  categories: "ক্যাটাগরি",
  tags: "ট্যাগ",
  static_pages: "পেজ",
  settings: "সেটিংস",
  profiles: "ব্যবহারকারী",
  media: "ছবি",
  polls: "পোল",
  galleries: "গ্যালারি",
  videos: "ভিডিও",
  comments: "কমেন্ট",
  ads: "বিজ্ঞাপন",
  epapers: "ই-পেপার",
};

type Row = {
  id: number;
  at: string;
  actor: string | null;
  actor_role: string | null;
  table_name: string;
  record_id: string | null;
  action: string;
  changed: string[] | null;
};

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string; page?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isAdminRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু অ্যাডমিনদের জন্য।</p>;
  }

  const table = sp.table && sp.table in TABLES ? sp.table : "";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const size = 50;

  const supabase = await createClient();
  let query = supabase
    .from("audit_logs")
    .select("id, at, actor, actor_role, table_name, record_id, action, changed")
    .order("id", { ascending: false })
    .range((page - 1) * size, page * size - 1);
  if (table) query = query.eq("table_name", table);
  const { data } = await query;
  const rows = (data ?? []) as Row[];

  const actorIds = [...new Set(rows.map((r) => r.actor).filter((v): v is string => Boolean(v)))];
  const { data: people } = actorIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", actorIds)
    : { data: [] };
  const nameOf = new Map(((people ?? []) as { id: string; full_name: string | null }[]).map((p) => [p.id, p.full_name || "(নাম নেই)"]));

  const link = (p: number, t: string) => `/admin/audit?${new URLSearchParams({ ...(t ? { table: t } : {}), ...(p > 1 ? { page: String(p) } : {}) }).toString()}`;

  return (
    <div className="space-y-5">
      <h1 className={ui.h1}>অডিট লগ</h1>
      <p className={ui.muted}>কে কখন কী বদলেছে তার তালিকা (শুধু অ্যাডমিন দেখতে পারেন)। খসড়ার স্বয়ংক্রিয় সেভ এখানে আসে না।</p>

      <nav aria-label="ফিল্টার" className="flex flex-wrap gap-2">
        <Link href="/admin/audit" className={table === "" ? ui.btn : ui.btnGhost}>
          সব
        </Link>
        {Object.entries(TABLES).map(([key, label]) => (
          <Link key={key} href={link(1, key)} className={table === key ? ui.btn : ui.btnGhost}>
            {label}
          </Link>
        ))}
      </nav>

      <ul className="space-y-2">
        {rows.length === 0 && <li className={ui.muted}>কোনো তথ্য নেই।</li>}
        {rows.map((r) => (
          <li key={r.id} className={ui.card}>
            <p className="font-medium">
              {TABLES[r.table_name] ?? r.table_name} #{r.record_id} · {ACTIONS[r.action] ?? r.action}
            </p>
            <p className={ui.muted}>
              {r.actor ? nameOf.get(r.actor) ?? "অজানা" : "সিস্টেম"}
              {r.actor_role ? ` (${r.actor_role})` : ""} · {formatBnDateTime(r.at)}
              {r.changed && r.changed.length > 0 ? ` · বদলেছে: ${r.changed.join(", ")}` : ""}
            </p>
          </li>
        ))}
      </ul>

      <nav aria-label="পাতা" className="flex justify-between gap-3">
        {page > 1 ? (
          <Link href={link(page - 1, table)} className={ui.btnGhost}>
            ← আগের
          </Link>
        ) : (
          <span />
        )}
        {rows.length === size && (
          <Link href={link(page + 1, table)} className={ui.btnGhost}>
            পরের →
          </Link>
        )}
      </nav>
    </div>
  );
}
