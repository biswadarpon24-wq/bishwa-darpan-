-- ফেজ ৩-এর পরে যাচাই। ১ম ফলাফল ফাঁকা (০ সারি) হওয়া চাই।
select c.relname as table_without_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;

-- নতুন নিয়মের প্রত্যাশিত সংখ্যা: ad_slots 2, ads 2, ad_stats_daily 1, settings 6
-- (view_sources_daily-তে ইচ্ছা করেই কোনো নিয়ম নেই: শুধু ফাংশন দিয়ে ব্যবহার হয়)
select tablename, count(*) as policies
from pg_policies
where schemaname = 'public' and tablename in ('ad_slots', 'ads', 'ad_stats_daily', 'settings')
group by tablename
order by tablename;

-- লগইন-না-করা পাঠক কী পায় (পরীক্ষা শেষে বাতিল হয়)
begin;
set local role anon;
select 'পাঠক বিজ্ঞাপনের জায়গা দেখছে' as test, count(*) as result from public.ad_slots; -- প্রত্যাশিত: ৫
select 'পাঠক চালু বিজ্ঞাপন দেখছে' as test, count(*) as result from public.ads;
rollback;
-- নিচেরটি "permission denied" দিলে সেটাই সঠিক:
-- begin; set local role anon; select count(*) from public.ad_stats_daily; rollback;
-- নিচেরটি "অনুমতি নেই"/"permission denied" দিলে সঠিক (অ্যানালিটিক্স শুধু সম্পাদকের):
-- begin; set local role anon; select * from public.analytics_daily(7); rollback;
