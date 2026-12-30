-- ফেজ ২: পাঠকের সঙ্গে সম্পর্ক ও সম্পাদকীয় সুবিধা
-- কমেন্ট, রিপোর্ট, নিউজলেটার, পুশ, পোল, গ্যালারি, ভিডিও, লাইভ ব্লগ, পাঠকের অ্যাকাউন্ট (বুকমার্ক/ফলো/ইতিহাস),
-- সহকারী সম্পাদকের ক্যাটাগরি-ভিত্তিক ক্ষমতা, অডিট লগ।
-- 0001–0004 চালানোর পরে Supabase SQL Editor-এ একবারই চালান।

-- ---------- ১) সহায়ক: সহকারী সম্পাদকের ক্যাটাগরি ----------
create table public.editor_categories (
  user_id uuid not null references public.profiles (id) on delete cascade,
  category_id bigint not null references public.categories (id) on delete cascade,
  primary key (user_id, category_id)
);

alter table public.editor_categories enable row level security;

create policy "editor_categories: read own or admins"
  on public.editor_categories for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

create policy "editor_categories: admins manage"
  on public.editor_categories for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on public.editor_categories from anon;
grant select, insert, update, delete on public.editor_categories to authenticated;

create or replace function public.is_scoped_editor_for(p_category_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() = 'sub_editor', false)
    and exists (
      select 1 from public.editor_categories ec
      where ec.user_id = (select auth.uid())
        and ec.category_id = p_category_id
    )
$$;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() in ('super_admin', 'admin', 'editor', 'moderator'), false)
$$;

create or replace function public.is_photo_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() in ('super_admin', 'admin', 'editor', 'photo_editor'), false)
$$;

-- সহকারী সম্পাদক নিজের ক্যাটাগরির খবর দেখতে, বদলাতে ও প্রকাশ করতে পারবেন
create policy "articles: scoped editors read"
  on public.articles for select to authenticated
  using (public.is_scoped_editor_for(category_id));

create policy "articles: scoped editors update"
  on public.articles for update to authenticated
  using (public.is_scoped_editor_for(category_id))
  with check (public.is_scoped_editor_for(category_id));

create policy "article_tags: scoped editors manage"
  on public.article_tags for all to authenticated
  using (
    exists (
      select 1 from public.articles a
      where a.id = article_tags.article_id and public.is_scoped_editor_for(a.category_id)
    )
  )
  with check (
    exists (
      select 1 from public.articles a
      where a.id = article_tags.article_id and public.is_scoped_editor_for(a.category_id)
    )
  );

create policy "article_versions: scoped editors read"
  on public.article_versions for select to authenticated
  using (
    exists (
      select 1 from public.articles a
      where a.id = article_versions.article_id and public.is_scoped_editor_for(a.category_id)
    )
  );

-- ---------- ২) রেট-লিমিট (শুধু সার্ভার ব্যবহার করে) ----------
create table public.rate_limits (
  key text not null,
  created_at timestamptz not null default now()
);

create index rate_limits_key_idx on public.rate_limits (key, created_at);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- ---------- ৩) পাঠকের নিজস্ব তথ্য ----------
create table public.bookmarks (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  article_id bigint not null references public.articles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, article_id)
);

create table public.follows (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  category_id bigint not null references public.categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, category_id)
);

create table public.reading_history (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  article_id bigint not null references public.articles (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, article_id)
);

alter table public.bookmarks enable row level security;
alter table public.follows enable row level security;
alter table public.reading_history enable row level security;

create policy "bookmarks: own" on public.bookmarks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "follows: own" on public.follows for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "reading_history: own" on public.reading_history for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.bookmarks, public.follows, public.reading_history from anon;
grant select, insert, update, delete on public.bookmarks, public.follows, public.reading_history to authenticated;

-- ---------- ৪) কমেন্ট ও মডারেশন ----------
create type public.comment_status as enum ('pending', 'approved', 'rejected', 'spam');

create table public.comments (
  id bigint generated always as identity primary key,
  article_id bigint not null references public.articles (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  parent_id bigint references public.comments (id) on delete cascade,
  body text not null check (char_length(body) between 2 and 2000),
  status public.comment_status not null default 'pending',
  created_at timestamptz not null default now()
);

create index comments_article_idx on public.comments (article_id, status, created_at);
create index comments_status_idx on public.comments (status, created_at desc);

alter table public.comments enable row level security;

create policy "comments: read approved"
  on public.comments for select to anon, authenticated
  using (
    status = 'approved'
    and exists (select 1 from public.articles a where a.id = comments.article_id)
  );

create policy "comments: read own"
  on public.comments for select to authenticated
  using (user_id = (select auth.uid()));

create policy "comments: moderators read all"
  on public.comments for select to authenticated
  using (public.is_moderator());

create policy "comments: readers insert"
  on public.comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and public.current_app_role() is not null
  );

create policy "comments: moderators update"
  on public.comments for update to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());

create policy "comments: delete own or moderators"
  on public.comments for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_moderator());

revoke all on public.comments from anon;
grant select on public.comments to anon;
grant select, insert, update, delete on public.comments to authenticated;

-- স্প্যাম ও গতি সীমা: মিনিটে ৩টি, দিনে ৩০টির বেশি নয়; একাধিক লিংক বা নিষিদ্ধ শব্দ থাকলে "স্প্যাম"
create or replace function public.comments_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent integer;
  link_count integer;
  words jsonb;
  w text;
begin
  select count(*) into recent from public.comments
  where user_id = new.user_id and created_at > now() - interval '1 minute';
  if recent >= 3 then
    raise exception 'অনেক দ্রুত কমেন্ট করছেন। একটু পরে চেষ্টা করুন';
  end if;

  select count(*) into recent from public.comments
  where user_id = new.user_id and created_at > now() - interval '1 day';
  if recent >= 30 then
    raise exception 'আজকের কমেন্টের সীমা শেষ হয়েছে';
  end if;

  new.status := 'pending';

  select count(*) into link_count from regexp_matches(new.body, 'https?://', 'g');
  if link_count > 2 then
    new.status := 'spam';
  end if;

  select s.value -> 'banned_words' into words from public.settings s where s.key = 'comments';
  if words is not null and jsonb_typeof(words) = 'array' then
    for w in select jsonb_array_elements_text(words) loop
      if w <> '' and position(lower(w) in lower(new.body)) > 0 then
        new.status := 'spam';
        exit;
      end if;
    end loop;
  end if;

  return new;
end;
$$;

create trigger comments_before_insert
  before insert on public.comments
  for each row execute function public.comments_before_insert();

create table public.comment_reports (
  id bigint generated always as identity primary key,
  comment_id bigint not null references public.comments (id) on delete cascade,
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reason text check (reason is null or char_length(reason) <= 300),
  created_at timestamptz not null default now(),
  unique (comment_id, reporter_id)
);

alter table public.comment_reports enable row level security;

create policy "comment_reports: readers insert"
  on public.comment_reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));

create policy "comment_reports: moderators manage"
  on public.comment_reports for all to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());

revoke all on public.comment_reports from anon;
grant select, insert, update, delete on public.comment_reports to authenticated;

-- পাঠকের পেজে অনুমোদিত কমেন্ট ও মন্তব্যকারীর নাম (নাম ছাড়া অন্য কিছু প্রকাশ পায় না)
create or replace view public.comment_feed as
  select c.id, c.article_id, c.parent_id, c.body, c.created_at,
         coalesce(nullif(p.full_name, ''), 'পাঠক') as author_name
  from public.comments c
  join public.profiles p on p.id = c.user_id
  join public.articles a on a.id = c.article_id and a.status = 'published'
  where c.status = 'approved';

grant select on public.comment_feed to anon, authenticated;

-- ---------- ৫) "ভুল রিপোর্ট করুন" ----------
create table public.corrections (
  id bigint generated always as identity primary key,
  article_id bigint references public.articles (id) on delete set null,
  page_url text,
  message text not null check (char_length(message) between 5 and 2000),
  contact text check (contact is null or char_length(contact) <= 200),
  status text not null default 'new' check (status in ('new', 'handled')),
  created_at timestamptz not null default now(),
  handled_by uuid references public.profiles (id) on delete set null,
  handled_at timestamptz
);

alter table public.corrections enable row level security;

create policy "corrections: moderators manage"
  on public.corrections for all to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());

revoke all on public.corrections from anon;
grant select, update, delete on public.corrections to authenticated;

-- ---------- ৬) নিউজলেটার ও পুশ ----------
create table public.subscribers (
  id bigint generated always as identity primary key,
  email text not null check (char_length(email) <= 254),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'unsubscribed')),
  confirm_token uuid not null default gen_random_uuid(),
  unsubscribe_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  last_digest_at timestamptz
);

create unique index subscribers_email_idx on public.subscribers (lower(email));
create index subscribers_status_idx on public.subscribers (status);

alter table public.subscribers enable row level security;

create policy "subscribers: editors manage"
  on public.subscribers for all to authenticated
  using (public.is_editor())
  with check (public.is_editor());

revoke all on public.subscribers from anon;
grant select, update, delete on public.subscribers to authenticated;

create table public.push_subscriptions (
  id bigint generated always as identity primary key,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

create policy "push_subscriptions: editors read"
  on public.push_subscriptions for select to authenticated
  using (public.is_editor());

revoke all on public.push_subscriptions from anon;
grant select on public.push_subscriptions to authenticated;

-- ---------- ৭) পোল ----------
create table public.polls (
  id bigint generated always as identity primary key,
  question text not null check (char_length(question) between 3 and 300),
  is_active boolean not null default false,
  closes_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.poll_options (
  id bigint generated always as identity primary key,
  poll_id bigint not null references public.polls (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 150),
  sort_order integer not null default 0
);

create table public.poll_votes (
  poll_id bigint not null references public.polls (id) on delete cascade,
  voter_hash text not null,
  option_id bigint not null references public.poll_options (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id, voter_hash)
);

alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;

create policy "polls: public read active" on public.polls for select to anon, authenticated using (is_active);
create policy "polls: editors manage" on public.polls for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

create policy "poll_options: public read" on public.poll_options for select to anon, authenticated
  using (exists (select 1 from public.polls p where p.id = poll_options.poll_id and p.is_active));
create policy "poll_options: editors manage" on public.poll_options for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

revoke all on public.polls, public.poll_options, public.poll_votes from anon;
revoke all on public.poll_votes from authenticated;
grant select on public.polls, public.poll_options to anon;
grant select, insert, update, delete on public.polls, public.poll_options to authenticated;

create or replace function public.poll_results(p_poll_id bigint)
returns table (option_id bigint, label text, votes bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.label, count(v.voter_hash)::bigint
  from public.poll_options o
  join public.polls p on p.id = o.poll_id
  left join public.poll_votes v on v.option_id = o.id
  where o.poll_id = p_poll_id
    and (p.is_active or public.is_staff())
  group by o.id, o.label, o.sort_order
  order by o.sort_order, o.id
$$;

grant execute on function public.poll_results(bigint) to anon, authenticated;

-- ---------- ৮) ফটো গ্যালারি ও ভিডিও ----------
create table public.galleries (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 200),
  description text check (description is null or char_length(description) <= 1000),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.gallery_items (
  id bigint generated always as identity primary key,
  gallery_id bigint not null references public.galleries (id) on delete cascade,
  path text not null,
  caption text,
  credit text,
  sort_order integer not null default 0
);

create index gallery_items_idx on public.gallery_items (gallery_id, sort_order, id);

create table public.videos (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 200),
  url text not null check (char_length(url) <= 500),
  description text check (description is null or char_length(description) <= 1000),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.galleries enable row level security;
alter table public.gallery_items enable row level security;
alter table public.videos enable row level security;

create policy "galleries: public read published" on public.galleries for select to anon, authenticated using (is_published);
create policy "galleries: managers manage" on public.galleries for all to authenticated
  using (public.is_photo_manager()) with check (public.is_photo_manager());

create policy "gallery_items: public read published" on public.gallery_items for select to anon, authenticated
  using (exists (select 1 from public.galleries g where g.id = gallery_items.gallery_id and g.is_published));
create policy "gallery_items: managers manage" on public.gallery_items for all to authenticated
  using (public.is_photo_manager()) with check (public.is_photo_manager());

create policy "videos: public read published" on public.videos for select to anon, authenticated using (is_published);
create policy "videos: managers manage" on public.videos for all to authenticated
  using (public.is_photo_manager()) with check (public.is_photo_manager());

revoke all on public.galleries, public.gallery_items, public.videos from anon;
grant select on public.galleries, public.gallery_items, public.videos to anon;
grant select, insert, update, delete on public.galleries, public.gallery_items, public.videos to authenticated;

-- ---------- ৯) লাইভ ব্লগ ----------
alter table public.articles add column is_live boolean not null default false;

create table public.live_updates (
  id bigint generated always as identity primary key,
  article_id bigint not null references public.articles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 3000),
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles (id) on delete set null default auth.uid()
);

create index live_updates_idx on public.live_updates (article_id, id desc);

alter table public.live_updates enable row level security;

create policy "live_updates: read visible"
  on public.live_updates for select to anon, authenticated
  using (exists (select 1 from public.articles a where a.id = live_updates.article_id));

create policy "live_updates: editors manage"
  on public.live_updates for all to authenticated
  using (
    public.is_editor()
    or exists (select 1 from public.articles a where a.id = live_updates.article_id and public.is_scoped_editor_for(a.category_id))
  )
  with check (
    public.is_editor()
    or exists (select 1 from public.articles a where a.id = live_updates.article_id and public.is_scoped_editor_for(a.category_id))
  );

revoke all on public.live_updates from anon;
grant select on public.live_updates to anon;
grant select, insert, update, delete on public.live_updates to authenticated;

-- ---------- ১০) অডিট লগ: কে কখন কী বদলেছে ----------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  actor_role text,
  table_name text not null,
  record_id text,
  action text not null,
  changed text[]
);

create index audit_logs_at_idx on public.audit_logs (at desc);

alter table public.audit_logs enable row level security;

create policy "audit_logs: admins read"
  on public.audit_logs for select to authenticated
  using (public.is_admin());

revoke all on public.audit_logs from anon;
grant select on public.audit_logs to authenticated;

create or replace function public.audit_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid text;
  chg text[];
begin
  if tg_op = 'DELETE' then
    rid := coalesce(to_jsonb(old) ->> 'id', to_jsonb(old) ->> 'key', to_jsonb(old) ->> 'slug');
  else
    rid := coalesce(to_jsonb(new) ->> 'id', to_jsonb(new) ->> 'key', to_jsonb(new) ->> 'slug');
  end if;

  if tg_op = 'UPDATE' then
    -- স্বয়ংক্রিয় সেভে খসড়ার বদল লগে ভরে না
    if tg_table_name = 'articles' then
      if new.status = old.status and new.status = 'draft' then
        return new;
      end if;
    end if;
    select array_agg(n.key order by n.key) into chg
    from jsonb_each(to_jsonb(new)) n
    join jsonb_each(to_jsonb(old)) o on o.key = n.key
    where n.value is distinct from o.value
      and n.key not in ('updated_at', 'search_text');
    if chg is null then
      return new;
    end if;
  end if;

  insert into public.audit_logs (actor, actor_role, table_name, record_id, action, changed)
  values ((select auth.uid()), public.current_app_role()::text, tg_table_name, rid, tg_op, chg);

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger audit_articles after insert or update or delete on public.articles
  for each row execute function public.audit_trigger();
create trigger audit_categories after insert or update or delete on public.categories
  for each row execute function public.audit_trigger();
create trigger audit_tags after insert or update or delete on public.tags
  for each row execute function public.audit_trigger();
create trigger audit_static_pages after insert or update or delete on public.static_pages
  for each row execute function public.audit_trigger();
create trigger audit_settings after insert or update or delete on public.settings
  for each row execute function public.audit_trigger();
create trigger audit_profiles after update or delete on public.profiles
  for each row execute function public.audit_trigger();
create trigger audit_media after insert or delete on public.media
  for each row execute function public.audit_trigger();
create trigger audit_polls after insert or update or delete on public.polls
  for each row execute function public.audit_trigger();
create trigger audit_galleries after insert or update or delete on public.galleries
  for each row execute function public.audit_trigger();
create trigger audit_videos after insert or update or delete on public.videos
  for each row execute function public.audit_trigger();
create trigger audit_comments after update or delete on public.comments
  for each row execute function public.audit_trigger();
