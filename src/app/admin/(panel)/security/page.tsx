import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { roleLabels } from "@/lib/roles";
import { disableMfaAction } from "@/lib/actions/security";
import Flash from "@/components/admin/Flash";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import MfaSetup from "@/components/admin/MfaSetup";
import ChangePasswordForm from "@/components/admin/ChangePasswordForm";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "নিরাপত্তা" };

export default async function SecurityPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  const supabase = await createClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const verified = factors?.totp?.[0];

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>নিরাপত্তা</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <section className={ui.card}>
        <p>
          <span className="text-muted">ইমেইল:</span> {viewer.email}
        </p>
        <p>
          <span className="text-muted">রোল:</span> {roleLabels[viewer.role]}
        </p>
      </section>

      <section className={ui.card} aria-labelledby="mfa-title">
        <h2 id="mfa-title" className={`${ui.h2} mb-2`}>
          ২-ধাপ যাচাই (অথেনটিকেটর অ্যাপ)
        </h2>
        {verified ? (
          <div className="space-y-3">
            <p className="text-green-800">চালু আছে। লগইনের সময় অ্যাপের কোড লাগবে।</p>
            <form action={disableMfaAction}>
              <input type="hidden" name="factorId" value={verified.id} />
              <ConfirmSubmit
                className={ui.btnDanger}
                message="২-ধাপ যাচাই বন্ধ করলে অ্যাকাউন্ট কম নিরাপদ হবে। বন্ধ করবেন?"
              >
                বন্ধ করুন
              </ConfirmSubmit>
            </form>
          </div>
        ) : (
          <div className="space-y-3">
            <p className={ui.muted}>
              এখনো চালু নেই। কর্মী অ্যাকাউন্টে এটি চালু রাখা দৃঢ়ভাবে সুপারিশ করা হয়,
              কারণ পাসওয়ার্ড ফাঁস হলেও কেউ ঢুকতে পারবে না।
            </p>
            <MfaSetup />
          </div>
        )}
      </section>

      <section className={ui.card} aria-labelledby="pw-title">
        <h2 id="pw-title" className={`${ui.h2} mb-3`}>
          পাসওয়ার্ড বদলান
        </h2>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
