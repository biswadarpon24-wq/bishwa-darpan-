// সাইটের মূল তথ্য এক জায়গায়। নাম, স্লোগান বা লোগো বদলাতে চাইলে শুধু এই ফাইল বদলান।
export const siteConfig = {
  name: "বিশ্বদর্পণ",
  nameEn: "Bishwa Darpan",
  tagline: "বিশ্বের প্রতিটা অধ্যায় দর্পণের পাতায়",
  description:
    "বিশ্বদর্পণ: বাংলাদেশ ও বিশ্বের সর্বশেষ খবর, রাজনীতি, অর্থনীতি, খেলা, বিনোদন ও আরও অনেক কিছু।",
  // Netlify নিজে URL দেয়; নিজের ডোমেইন নিলে NEXT_PUBLIC_SITE_URL সেট করবেন।
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.URL ??
    "http://localhost:3000",
  // আপনার লোগো: public ফোল্ডারে logo.png নামে আপলোড করুন।
  // অন্য নাম বা ধরন হলে (যেমন logo.jpg) এখানকার নামটি বদলান।
  logo: "/logo.png",
  // লোগোর ছবিতেই যদি "বিশ্বদর্পণ" লেখা থাকে, তাহলে এটি false করুন।
  showNameBesideLogo: true,
  locale: "bn_BD",
};
