export const metadata = { title: "অফলাইন", robots: { index: false } };

// ইন্টারনেট না থাকলে অ্যাপ/ব্রাউজারে এই পেজ দেখায় (সার্ভিস ওয়ার্কার ক্যাশ করে রাখে)
export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-3xl font-bold">ইন্টারনেট সংযোগ নেই</h1>
      <p className="mt-3 text-muted">সংযোগ ফিরলে আবার চেষ্টা করুন।</p>
    </div>
  );
}
