-- ধাপ ২ক (৩/৩): খবর (articles) ও খবর-ট্যাগ সম্পর্ক
-- 0001 ও 0002 চালানোর পরে একবারই চালান।

-- খবরের অবস্থা: খসড়া → রিভিউয়ে → (শিডিউল) → প্রকাশিত; প্রত্যাহার হলে unpublished
create type public.article_status as enum (
  'draft',
  'in_review',
  'scheduled',
  'published',
  'unpublished'
);

create table public.articles (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 300),
  subtitle text check (subtitle is null or char_length(subtitle) <= 400),
  slug text not null check (char_length(slug) between 1 and 200),
  summary text check (summary is null or char_length(summary) <= 600),
  -- খবরের বডি: এডিটরের (TipTap) JSON কাঠামো
  body jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  category_id bigint references public.categories (id) on delete restrict,
  author_id uuid not null references public.profiles (id) on delete restrict,
  feature_image_path text,
  feature_image_caption text,
  feature_image_credit text,
  status public.article_status not null default 'draft',
  is_breaking boolean not null default false,
  breaking_until timestamptz,
  scheduled_at timestamptz,
  published_at timestamptz,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint articles_scheduled_needs_time
    check (status <> 'scheduled' or scheduled_at is not null),
  constraint articles_live_needs_category
    check (status not in ('scheduled', 'published') or category_id is not null)
);

create index articles_published_idx on public.articles (published_at desc)
  where status = 'published';
create index articles_category_idx on public.articles (category_id, published_at desc);
create index articles_author_idx on public.articles (author_id);
create index articles_status_idx on public.articles (status);

-- প্রকাশ হওয়ার মুহূর্তে published_at বসে যায়; প্রতিটি বদলে updated_at নতুন হয়
create or replace function public.articles_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger articles_before_write
  before insert or update on public.articles
  for each row execute function public.articles_before_write();

create table public.article_tags (
  article_id bigint not null references public.articles (id) on delete cascade,
  tag_id bigint not null references public.tags (id) on delete cascade,
  primary key (article_id, tag_id)
);

create index article_tags_tag_idx on public.article_tags (tag_id);

alter table public.articles enable row level security;
alter table public.article_tags enable row level security;

-- ---------- খবরের নিয়ম ----------

-- পাঠক (লগইন ছাড়াও): শুধু প্রকাশিত ও সময় হয়ে যাওয়া খবর
create policy "articles: public read published"
  on public.articles for select to anon, authenticated
  using (status = 'published' and published_at is not null and published_at <= now());

-- লেখক নিজের সব খবর দেখেন
create policy "articles: writers read own"
  on public.articles for select to authenticated
  using (author_id = (select auth.uid()));

-- সম্পাদকীয় রোল সব খবর দেখে
create policy "articles: editors read all"
  on public.articles for select to authenticated
  using (public.is_editor());

-- লেখক শুধু নিজের নামে খসড়া খবর তৈরি করতে পারেন
create policy "articles: writers insert drafts"
  on public.articles for insert to authenticated
  with check (
    public.can_write_articles()
    and author_id = (select auth.uid())
    and status = 'draft'
    and is_breaking = false
    and published_at is null
    and scheduled_at is null
  );

create policy "articles: editors insert"
  on public.articles for insert to authenticated
  with check (public.is_editor());

-- লেখক নিজের খসড়া বদলাতে ও রিভিউয়ে জমা দিতে পারেন, কিন্তু প্রকাশ করতে পারেন না
create policy "articles: writers update own drafts"
  on public.articles for update to authenticated
  using (
    public.can_write_articles()
    and author_id = (select auth.uid())
    and status = 'draft'
  )
  with check (
    author_id = (select auth.uid())
    and status in ('draft', 'in_review')
    and is_breaking = false
    and published_at is null
    and scheduled_at is null
  );

create policy "articles: editors update"
  on public.articles for update to authenticated
  using (public.is_editor())
  with check (public.is_editor());

create policy "articles: writers delete own drafts"
  on public.articles for delete to authenticated
  using (
    public.can_write_articles()
    and author_id = (select auth.uid())
    and status = 'draft'
  );

create policy "articles: editors delete"
  on public.articles for delete to authenticated
  using (public.is_editor());

-- ---------- খবর-ট্যাগের নিয়ম ----------
-- নিচের exists (...) অংশ খবরের নিজের RLS মেনে চলে, তাই যে খবর দেখা যায় না তার ট্যাগও দেখা যায় না

create policy "article_tags: read visible"
  on public.article_tags for select to anon, authenticated
  using (
    exists (select 1 from public.articles a where a.id = article_tags.article_id)
  );

create policy "article_tags: manage editable"
  on public.article_tags for all to authenticated
  using (
    exists (
      select 1 from public.articles a
      where a.id = article_tags.article_id
        and (
          public.is_editor()
          or (a.author_id = (select auth.uid()) and a.status = 'draft')
        )
    )
  )
  with check (
    exists (
      select 1 from public.articles a
      where a.id = article_tags.article_id
        and (
          public.is_editor()
          or (a.author_id = (select auth.uid()) and a.status = 'draft')
        )
    )
  );

revoke all on public.articles from anon;
revoke all on public.article_tags from anon;
grant select on public.articles to anon;
grant select on public.article_tags to anon;
grant select, insert, update, delete on public.articles to authenticated;
grant select, insert, update, delete on public.article_tags to authenticated;
