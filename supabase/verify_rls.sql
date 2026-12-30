-- যাচাই: সব সেটআপ ঠিক আছে কিনা। চালিয়ে ফলাফল দেখুন।

-- ১) RLS ছাড়া কোনো টেবিল থাকলে এখানে দেখাবে। ফলাফল ফাঁকা (০ সারি) হওয়া চাই।
select c.relname as table_without_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and not c.relrowsecurity;

-- ২) প্রতিটি টেবিলে কয়টি নিয়ম (policy) আছে
select tablename, count(*) as policies
from pg_policies
where schemaname = 'public'
group by tablename
order by tablename;
-- প্রত্যাশিত: article_tags 2, article_versions 2, articles 9, categories 5,
--            homepage_slots 2, media 4, profiles 4, settings 2, static_pages 2, tags 4
-- (article_views_daily-তে ইচ্ছা করেই কোনো নিয়ম নেই; এটি শুধু ফাংশন দিয়ে ব্যবহার হয়)

-- ৩) লগইন-না-করা পাঠক কী দেখতে পায় (পরীক্ষা শেষে নিজে থেকে বাতিল হয়, কিছু বদলায় না)
begin;
set local role anon;
select 'পাঠক ক্যাটাগরি দেখছে' as test, count(*) as result from public.categories;      -- প্রত্যাশিত: ১৪
select 'পাঠক খবর দেখছে' as test, count(*) as result from public.articles;               -- এখন প্রত্যাশিত: ০
select 'পাঠক সেটিংস দেখছে' as test, count(*) as result from public.settings;             -- প্রত্যাশিত: ১
select 'পাঠক প্রকাশিত পেজ দেখছে' as test, count(*) as result from public.static_pages;  -- এখন প্রত্যাশিত: ০
rollback;
