-- ফেজ ৩: আয় ও বিশ্লেষণ
-- বিজ্ঞাপন ম্যানেজার (ছবি/AdSense/অ্যাফিলিয়েট), বিজ্ঞাপনের গণনা, পঠনের উৎস ও অ্যানালিটিক্স,
-- স্পনসরড খবর, উইজেট বোর্ডে সম্পাদকের লেখার অনুমতি।
-- 0005 চালানোর পরে Supabase SQL Editor-এ একবারই চালান।

-- ---------- ১) সহায়ক রোল-ফাংশন ----------
create or replace function public.is_ad_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() in ('super_admin', 'admin', 'ad_manager'), false)
$$;

-- ---------- ২) বিজ্ঞাপনের জায়গা ও বিজ্ঞাপন ----------
create table public.ad_slots (
  key text primary key check (key ~ '^[a-z0-9_]+$'),
  label text not null,
  hint text,
  is_active boolean not null default true
);

insert into public.ad_slots (key, label, hint) values
  ('header_banner', 'হেডারের নিচে ব্যানার', 'ডেস্কটপে ৭২৮×৯০, ফোনে ৩২০×৫০ বা ৩২০×১০০'),
  ('home_sidebar', 'হোমপেজের পাশের ঘর', '৩০০×২৫০'),
  ('article_top', 'খবরের শুরুতে', '৩৩৬×২৮০ বা ৩২০×১০০'),
  ('article_bottom', 'খবরের শেষে', '৩৩৬×২৮০ বা ৩২০×১০০'),
  ('footer_banner', 'ফুটারের ওপরে ব্যানার', '৭২৮×৯০ বা ৩২০×৫০')
on conflict (key) do nothing;

create table public.ads (
  id bigint generated always as identity primary key,
  slot_key text not null references public.ad_slots (key) on update cascade on delete cascade,
  title text not null check (char_length(title) between 1 and 150),
  advertiser text check (advertiser is null or char_length(advertiser) <= 120),
  kind text not null check (kind in ('image', 'adsense', 'affiliate')),
  image_path text,
  link_url text check (link_url is null or link_url ~ '^https?://'),
  alt_text text check (alt_text is null or char_length(alt_text) <= 200),
  adsense_slot_id text check (adsense_slot_id is null or adsense_slot_id ~ '^[0-9]+$'),
  link_text text check (link_text is null or char_length(link_text) <= 200),
  weight integer not null default 1 check (weight between 1 and 100),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint ads_kind_fields check (
    (kind = 'image' and image_path is not null and link_url is not null)
    or (kind = 'adsense' and adsense_slot_id is not null)
    or (kind = 'affiliate' and link_url is not null and link_text is not null)
  )
);

create index ads_slot_idx on public.ads (slot_key, is_active);

alter table public.ad_slots enable row level security;
alter table public.ads enable row level security;

create policy "ad_slots: public read" on public.ad_slots for select to anon, authenticated using (true);
create policy "ad_slots: managers manage" on public.ad_slots for all to authenticated
  using (public.is_ad_manager()) with check (public.is_ad_manager());

create policy "ads: public read live"
  on public.ads for select to anon, authenticated
  using (
    is_active
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now())
    and exists (select 1 from public.ad_slots s where s.key = ads.slot_key and s.is_active)
  );

create policy "ads: managers manage" on public.ads for all to authenticated
  using (public.is_ad_manager()) with check (public.is_ad_manager());

revoke all on public.ad_slots, public.ads from anon;
grant select on public.ad_slots, public.ads to anon;
grant select, insert, update, delete on public.ad_slots, public.ads to authenticated;

create table public.ad_stats_daily (
  ad_id bigint not null references public.ads (id) on delete cascade,
  day date not null,
  impressions integer not null default 0,
  clicks integer not null default 0,
  primary key (ad_id, day)
);

alter table public.ad_stats_daily enable row level security;

create policy "ad_stats_daily: managers read"
  on public.ad_stats_daily for select to authenticated
  using (public.is_ad_manager());

revoke all on public.ad_stats_daily from anon;
grant select on public.ad_stats_daily to authenticated;

-- ইমপ্রেশন/ক্লিক গণনা। যে কেউ ডাকতে পারে, তাই সংখ্যা আনুমানিক ধরতে হবে
create or replace function public.record_ad_event(p_ad_id bigint, p_kind text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_kind not in ('impression', 'click') then
    return;
  end if;
  if exists (select 1 from public.ads a where a.id = p_ad_id and a.is_active) then
    insert into public.ad_stats_daily as s (ad_id, day, impressions, clicks)
    values (
      p_ad_id,
      (now() at time zone 'Asia/Dhaka')::date,
      case when p_kind = 'impression' then 1 else 0 end,
      case when p_kind = 'click' then 1 else 0 end
    )
    on conflict (ad_id, day) do update
      set impressions = s.impressions + case when p_kind = 'impression' then 1 else 0 end,
          clicks = s.clicks + case when p_kind = 'click' then 1 else 0 end;
  end if;
end;
$$;

grant execute on function public.record_ad_event(bigint, text) to anon, authenticated;

-- ---------- ৩) পঠনের উৎস ও অ্যানালিটিক্স ----------
create table public.view_sources_daily (
  day date not null,
  source text not null check (source in ('direct', 'google', 'facebook', 'social', 'other')),
  views integer not null default 0,
  primary key (day, source)
);

alter table public.view_sources_daily enable row level security;
revoke all on public.view_sources_daily from anon, authenticated;

create or replace function public.increment_article_view_v2(p_article_id bigint, p_source text default 'other')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  src text := case when p_source in ('direct', 'google', 'facebook', 'social', 'other') then p_source else 'other' end;
  today date := (now() at time zone 'Asia/Dhaka')::date;
begin
  if exists (
    select 1 from public.articles a
    where a.id = p_article_id and a.status = 'published' and a.published_at <= now()
  ) then
    insert into public.article_views_daily as v (article_id, day, views)
    values (p_article_id, today, 1)
    on conflict (article_id, day) do update set views = v.views + 1;

    insert into public.view_sources_daily as s (day, source, views)
    values (today, src, 1)
    on conflict (day, source) do update set views = s.views + 1;
  end if;
end;
$$;

grant execute on function public.increment_article_view_v2(bigint, text) to anon, authenticated;

create or replace function public.analytics_daily(p_days integer default 30)
returns table (d date, total bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_editor() then
    raise exception 'অনুমতি নেই';
  end if;
  return query
    select v.day, sum(v.views)::bigint
    from public.article_views_daily v
    where v.day >= ((now() at time zone 'Asia/Dhaka')::date - (greatest(p_days, 1) - 1))
    group by v.day
    order by v.day;
end;
$$;

create or replace function public.analytics_top_articles(p_days integer default 7, p_limit integer default 10)
returns table (article_id bigint, title text, total bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_editor() then
    raise exception 'অনুমতি নেই';
  end if;
  return query
    select a.id, a.title, sum(v.views)::bigint as t
    from public.article_views_daily v
    join public.articles a on a.id = v.article_id
    where v.day >= ((now() at time zone 'Asia/Dhaka')::date - (greatest(p_days, 1) - 1))
    group by a.id, a.title
    order by t desc
    limit least(greatest(p_limit, 1), 50);
end;
$$;

create or replace function public.analytics_by_category(p_days integer default 7)
returns table (category_name text, total bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_editor() then
    raise exception 'অনুমতি নেই';
  end if;
  return query
    select coalesce(c.name, 'ক্যাটাগরি নেই'), sum(v.views)::bigint as t
    from public.article_views_daily v
    join public.articles a on a.id = v.article_id
    left join public.categories c on c.id = a.category_id
    where v.day >= ((now() at time zone 'Asia/Dhaka')::date - (greatest(p_days, 1) - 1))
    group by c.name
    order by t desc;
end;
$$;

create or replace function public.analytics_by_author(p_days integer default 7)
returns table (author_name text, articles bigint, total bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_editor() then
    raise exception 'অনুমতি নেই';
  end if;
  return query
    select coalesce(nullif(p.full_name, ''), '(নাম নেই)'), count(distinct a.id)::bigint, sum(v.views)::bigint as t
    from public.article_views_daily v
    join public.articles a on a.id = v.article_id
    join public.profiles p on p.id = a.author_id
    where v.day >= ((now() at time zone 'Asia/Dhaka')::date - (greatest(p_days, 1) - 1))
    group by p.id, p.full_name
    order by t desc
    limit 30;
end;
$$;

create or replace function public.analytics_sources(p_days integer default 7)
returns table (source text, total bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_editor() then
    raise exception 'অনুমতি নেই';
  end if;
  return query
    select s.source, sum(s.views)::bigint as t
    from public.view_sources_daily s
    where s.day >= ((now() at time zone 'Asia/Dhaka')::date - (greatest(p_days, 1) - 1))
    group by s.source
    order by t desc;
end;
$$;

-- এই ফাংশনগুলো ভেতরে নিজেই রোল যাচাই করে; লগইন-না-করা কেউ ডাকলে "অনুমতি নেই" পায়
grant execute on function public.analytics_daily(integer) to authenticated;
grant execute on function public.analytics_top_articles(integer, integer) to authenticated;
grant execute on function public.analytics_by_category(integer) to authenticated;
grant execute on function public.analytics_by_author(integer) to authenticated;
grant execute on function public.analytics_sources(integer) to authenticated;
revoke execute on function public.analytics_daily(integer) from anon, public;
revoke execute on function public.analytics_top_articles(integer, integer) from anon, public;
revoke execute on function public.analytics_by_category(integer) from anon, public;
revoke execute on function public.analytics_by_author(integer) from anon, public;
revoke execute on function public.analytics_sources(integer) from anon, public;

-- ---------- ৪) স্পনসরড খবর ----------
alter table public.articles
  add column is_sponsored boolean not null default false,
  add column sponsor_name text check (sponsor_name is null or char_length(sponsor_name) <= 100);

-- ---------- ৫) সেটিংসের বিশেষ চাবি: সম্পাদক উইজেট বোর্ড, বিজ্ঞাপন ব্যবস্থাপক AdSense আইডি ----------
create policy "settings: editors write widgets"
  on public.settings for insert to authenticated
  with check (key = 'widgets' and public.is_editor());

create policy "settings: editors update widgets"
  on public.settings for update to authenticated
  using (key = 'widgets' and public.is_editor())
  with check (key = 'widgets' and public.is_editor());

create policy "settings: ad managers write ads key"
  on public.settings for insert to authenticated
  with check (key = 'ads' and public.is_ad_manager());

create policy "settings: ad managers update ads key"
  on public.settings for update to authenticated
  using (key = 'ads' and public.is_ad_manager())
  with check (key = 'ads' and public.is_ad_manager());

-- ---------- ৬) অডিট ----------
create trigger audit_ads after insert or update or delete on public.ads
  for each row execute function public.audit_trigger();
