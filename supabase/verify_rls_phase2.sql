-- ফেজ ২-এর পরে যাচাই। ১ম ফলাফল ফাঁকা (০ সারি) হওয়া চাই।
select c.relname as table_without_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;

-- প্রত্যাশিত নিয়মের সংখ্যা (ফেজ ১ + ফেজ ২):
-- article_tags 3, article_versions 3, articles 11, audit_logs 1, bookmarks 1, categories 5,
-- comment_reports 2, comments 6, corrections 1, editor_categories 2, follows 1, galleries 2,
-- gallery_items 2, homepage_slots 2, live_updates 2, media 4, poll_options 2, polls 2, profiles 4,
-- push_subscriptions 1, reading_history 1, settings 2, static_pages 2, subscribers 1, tags 4, videos 2
-- (rate_limits ও poll_votes-এ ইচ্ছা করেই কোনো নিয়ম নেই: শুধু সার্ভার ব্যবহার করে)
select tablename, count(*) as policies
from pg_policies
where schemaname = 'public'
group by tablename
order by tablename;

-- লগইন-না-করা পাঠক কী পায় (পরীক্ষা শেষে বাতিল হয়, কিছু বদলায় না)
begin;
set local role anon;
select 'পাঠক অনুমোদিত কমেন্ট দেখছে' as test, count(*) as result from public.comment_feed;
select 'পাঠক প্রকাশিত গ্যালারি দেখছে' as test, count(*) as result from public.galleries;
select 'পাঠক সক্রিয় পোল দেখছে' as test, count(*) as result from public.polls;
rollback;
-- নিচের দুটি "permission denied" দেখালে সেটাই সঠিক (পাঠক সাবস্ক্রাইবার বা ভোট-তালিকা দেখতে পারে না):
-- begin; set local role anon; select count(*) from public.subscribers; rollback;
-- begin; set local role anon; select count(*) from public.poll_votes; rollback;
