-- ফেজ ৪-এর পরে যাচাই। ১ম ফলাফল ফাঁকা (০ সারি) হওয়া চাই।
select c.relname as table_without_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;

-- নতুন নিয়মের প্রত্যাশিত সংখ্যা: article_translations 2, epapers 2, donations 1
-- (ai_usage-তে ইচ্ছা করেই কোনো নিয়ম নেই: শুধু ai_use_quota() ফাংশন দিয়ে ব্যবহার হয়)
select tablename, count(*) as policies
from pg_policies
where schemaname = 'public' and tablename in ('article_translations', 'epapers', 'donations')
group by tablename
order by tablename;

begin;
set local role anon;
select 'পাঠক প্রকাশিত অনুবাদ দেখছে' as test, count(*) as result from public.article_translations;
select 'পাঠক প্রকাশিত ই-পেপার দেখছে' as test, count(*) as result from public.epapers;
rollback;
-- নিচেরটি "permission denied" দিলে সেটাই সঠিক:
-- begin; set local role anon; select count(*) from public.donations; rollback;
