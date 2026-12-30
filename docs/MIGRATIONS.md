# ডাটাবেস মাইগ্রেশন চালানোর সঠিক ক্রম

Supabase ড্যাশবোর্ড → **SQL Editor → New query**। প্রতিটি ফাইল আলাদা query-তে, নিচের ক্রমে, **একবারই** চালান।
আবার চালালে "already exists" ত্রুটি আসে (ক্ষতি হয় না, কিন্তু ফাইলটি অর্ধেক চলে থাকতে পারে; ত্রুটি এলে আমাকে/ডেভেলপারকে জানান)।

| ক্রম | ফাইল | কী করে |
|---|---|---|
| ১ | `supabase/migrations/0001_profiles_roles.sql` | রোল, প্রোফাইল, রোল-ফাংশন, নতুন ইউজারের প্রোফাইল, নিজের রোল বাড়ানো ঠেকানো |
| ২ | `supabase/migrations/0002_categories_tags.sql` | ক্যাটাগরি ও ট্যাগ + RLS |
| ৩ | `supabase/migrations/0003_articles.sql` | খবর, খবর-ট্যাগ + RLS (লেখক/সম্পাদক/পাঠকের নিয়ম) |
| ৪ | `supabase/seed.sql` | ১৪টি প্রাথমিক ক্যাটাগরি |
| ৫ | `supabase/migrations/0004_phase1_content.sql` | ছবির লাইব্রেরি ও স্টোরেজ, সংস্করণ-ইতিহাস, সেটিংস, পেজ, হোমপেজ স্লট, পঠন-সংখ্যা, সার্চ, শিডিউল প্রকাশ |
| ৬ | `supabase/seed_phase1.sql` | সাইট সেটিংস ও নীতি-পেজের খসড়া (অপ্রকাশিত) |
| ৭ | `supabase/migrations/0005_phase2_engagement.sql` | কমেন্ট, নিউজলেটার, পুশ, পোল, গ্যালারি, ভিডিও, লাইভ ব্লগ, পাঠকের অ্যাকাউন্টের তথ্য, সহকারী সম্পাদকের ক্ষমতা, অডিট লগ |
| ৮ | `supabase/migrations/0006_phase3_revenue.sql` | বিজ্ঞাপন, অ্যানালিটিক্স, স্পনসরড খবর |
| ৯ | `supabase/migrations/0007_phase4_expansion.sql` | ইংরেজি অনুবাদ, ই-পেপার, সহায়তা/দান, AI-সীমা |

## প্রতিটি ধাপের পরে যাচাই
- ৩-এর পরে: `supabase/verify_rls.sql` (ফেজ ১-এর প্রথম সংস্করণ; নতুন টেবিল যোগ হওয়ায় সংখ্যা পরে বদলেছে)
- ৬-এর পরে: `supabase/verify_rls.sql`
- ৭-এর পরে: `supabase/verify_rls_phase2.sql`
- ৮-এর পরে: `supabase/verify_rls_phase3.sql`
- ৯-এর পরে: `supabase/verify_rls_phase4.sql`
প্রতিটির প্রথম ফলাফল "RLS ছাড়া টেবিল" ফাঁকা (০ সারি) হওয়া চাই।

## আগের কিছু আগেই চালিয়ে থাকলে
আপনি যদি আগে বান্ডিল A–D-র সময় 0001–0004 ও seed ফাইলগুলো চালিয়ে থাকেন, তাহলে শুধু **০০০৫, ০০০৬, ০০০৭** চালান।

## প্রথম সুপার অ্যাডমিন
মাইগ্রেশন শেষ হলে: Supabase → **Authentication → Users → Add user → Create new user** (ইমেইল, শক্ত পাসওয়ার্ড, "Auto Confirm User" টিক)। তারপর SQL Editor-এ:
```sql
update public.profiles
set role = 'super_admin', full_name = 'আপনার নাম'
where id = (select id from auth.users where email = 'আপনার-ইমেইল');
```
