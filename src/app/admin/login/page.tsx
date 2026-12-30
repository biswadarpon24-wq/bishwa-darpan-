import { redirect } from "next/navigation";
import Logo from "@/components/layout/Logo";
import LoginForm from "@/components/admin/LoginForm";
import { getViewer } from "@/lib/auth";
import { isStaffRole } from "@/lib/roles";

export const metadata = { title: "লগইন" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [sp, viewer] = await Promise.all([searchParams, getViewer()]);

  if (viewer && isStaffRole(viewer.role)) {
    redirect(viewer.needsMfa ? "/admin/login/mfa" : "/admin");
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-panel px-4 py-10">
      <div className="w-full max-w-sm rounded-lg border border-rule bg-paper p-6 shadow-sm">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <h1 className="mb-4 text-center text-xl font-bold">কর্মীদের লগইন</h1>
        <LoginForm initialError={sp.error} />
      </div>
    </div>
  );
}
