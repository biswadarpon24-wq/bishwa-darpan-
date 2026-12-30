import { requireStaff } from "@/lib/auth";
import { canWriteRole } from "@/lib/roles";
import AiAssistant from "@/components/admin/AiAssistant";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "AI সহায়তা" };

export default async function AiPage() {
  const viewer = await requireStaff();
  if (!canWriteRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু লেখক, সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }
  const configured = Boolean(process.env.ANTHROPIC_API_KEY);

  return (
    <div className="space-y-5">
      <h1 className={ui.h1}>AI সহায়তা</h1>
      <div className={`${ui.card} space-y-2 text-sm`}>
        <p>
          অবস্থা: <b>{configured ? "চাবি বসানো আছে" : "চাবি বসানো নেই (ANTHROPIC_API_KEY)"}</b>
        </p>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>প্রতিবার ব্যবহারে আপনার Anthropic অ্যাকাউন্ট থেকে অর্থ খরচ হয়। প্রতিজনের দৈনিক সীমা ৩০ বার।</li>
          <li>লেখা Anthropic-এর API-তে পাঠানো হয়। অপ্রকাশিত বা সংবেদনশীল খবর পাঠানোর আগে ভেবে নিন।</li>
          <li>ফলাফল শুধু প্রস্তাব; খবরে নিজে থেকে কিছু বদলায় না। সম্পাদকীয় যাচাই বাধ্যতামূলক।</li>
        </ul>
      </div>
      <AiAssistant />
    </div>
  );
}
