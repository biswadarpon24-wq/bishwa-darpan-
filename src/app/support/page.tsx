import type { Metadata } from "next";
import SiteShell from "@/components/site/SiteShell";
import DonationForm from "@/components/site/DonationForm";
import { getSupportInfo } from "@/lib/data/support";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "আমাদের সহায়তা করুন",
  alternates: { canonical: "/support" },
};

export default async function SupportPage() {
  const info = await getSupportInfo();
  return (
    <SiteShell>
      <div className="mx-auto max-w-xl">
        <h1 className="border-t-[3px] border-brand pt-3 text-3xl font-bold sm:text-4xl">আমাদের সহায়তা করুন</h1>
        {!info.enabled ? (
          <p className="mt-6 text-muted">এই সুবিধা এখনো চালু হয়নি।</p>
        ) : (
          <div className="mt-4 space-y-6">
            {info.intro && <p className="whitespace-pre-line">{info.intro}</p>}
            {info.accounts && (
              <section className="rounded-md bg-panel p-4">
                <h2 className="text-lg font-bold">যেভাবে পাঠাবেন</h2>
                <p className="mt-1 whitespace-pre-line">{info.accounts}</p>
              </section>
            )}
            <DonationForm />
            <p className="text-xs text-muted">
              এটি স্বেচ্ছায় সহায়তা। অনলাইন পেমেন্ট এখানে সরাসরি হয় না; আপনার পাঠানো লেনদেনের তথ্য আমরা হাতে মিলিয়ে দেখি।
            </p>
          </div>
        )}
      </div>
    </SiteShell>
  );
}
