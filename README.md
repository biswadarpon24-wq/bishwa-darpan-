<<<<<<< HEAD
# বিশ্বদর্পণ নিউজ পোর্টাল (Bishwa Darpan)

Next.js (App Router) + TypeScript + Tailwind CSS + Supabase (PostgreSQL, Auth, Storage) + Netlify-ভিত্তিক বাংলা নিউজ পোর্টাল।
পাঠকের সাইট, অ্যাডমিন প্যানেল (খবর লেখা ও প্রকাশ, ছবি, হোমপেজ, কমেন্ট, নিউজলেটার, বিজ্ঞাপন, অ্যানালিটিক্স, ই-পেপার ইত্যাদি) এবং ডাটাবেস-নিরাপত্তা (RLS) এক প্রজেক্টে।

## আগে এই তিনটি নথি পড়ুন
1. `docs/SETUP.md` : ধাপে ধাপে চালু করার নির্দেশনা (Supabase → GitHub → Netlify)
2. `docs/FEATURE-STATUS.md` : কোন ফিচার সম্পূর্ণ, কোনটি আংশিক, কোনটি নেই
3. `docs/TESTING.md` : কী যাচাই হয়েছে এবং কী হয়নি

## ফোল্ডারের কাঠামো
```
.
├── src/
│   ├── app/                  পাতা ও API (পাঠকের সাইট, /admin, /api)
│   ├── components/           site/ (পাঠক), admin/ (অ্যাডমিন), editor/, article/, layout/
│   └── lib/                  data/ (ডাটাবেস কুয়েরি), actions/ (সার্ভার অ্যাকশন), supabase/ (ক্লায়েন্ট)
├── supabase/
│   ├── migrations/           0001…0007 (ক্রমানুসারে চালাতে হবে)
│   ├── seed.sql              প্রাথমিক ক্যাটাগরি
│   ├── seed_phase1.sql       সেটিংস ও নীতি-পেজের খসড়া
│   └── verify_rls*.sql       যাচাইয়ের SQL
├── docs/                     নির্দেশিকা ও নথি
├── tools/static-check.py     কোড না চালিয়ে করা সাধারণ যাচাই
├── public/                   লোগো, আইকন, sw.js
├── package.json, tsconfig.json, next.config.ts, netlify.toml, postcss.config.mjs
└── .env.example              দরকারি সেটিংসের নমুনা (আসল চাবি নয়)
```

## গোপন তথ্য
`.env.example` শুধু নমুনা। আসল চাবি ও পাসওয়ার্ড শুধু Netlify-র Environment variables-এ রাখুন; GitHub বা চ্যাটে কখনো নয়।
=======
# bishwa-darpan-
Bishwa Darpon – Professional Bangla News Portal
>>>>>>> 4b1595ce69804161c9ff558bd0f72bbbcb3bfe14
