-- ধাপ ২ক (২/৩): ক্যাটাগরি ও ট্যাগ
-- 0001 চালানোর পরে একবারই চালান।

create table public.categories (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 80),
  -- URL-এ ব্যবহার হয়, তাই ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন (যেমন: politics, world-news)
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  parent_id bigint references public.categories (id) on delete set null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.tags (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(name) between 1 and 80),
  slug text not null unique check (char_length(slug) between 1 and 120),
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;
alter table public.tags enable row level security;

-- ক্যাটাগরি: পাঠক শুধু সক্রিয়গুলো দেখে; কর্মীরা সব দেখে; সম্পাদক ও তার ওপরের রোল বদলাতে পারে
create policy "categories: public read active"
  on public.categories for select to anon, authenticated
  using (is_active);

create policy "categories: staff read all"
  on public.categories for select to authenticated
  using (public.is_staff());

create policy "categories: editors insert"
  on public.categories for insert to authenticated
  with check (public.is_editor());

create policy "categories: editors update"
  on public.categories for update to authenticated
  using (public.is_editor())
  with check (public.is_editor());

create policy "categories: editors delete"
  on public.categories for delete to authenticated
  using (public.is_editor());

-- ট্যাগ: সবাই দেখে; লেখকরা নতুন ট্যাগ বানাতে পারেন; বদল/মোছা শুধু সম্পাদকীয় রোল
create policy "tags: public read"
  on public.tags for select to anon, authenticated
  using (true);

create policy "tags: writers insert"
  on public.tags for insert to authenticated
  with check (public.can_write_articles());

create policy "tags: editors update"
  on public.tags for update to authenticated
  using (public.is_editor())
  with check (public.is_editor());

create policy "tags: editors delete"
  on public.tags for delete to authenticated
  using (public.is_editor());

revoke all on public.categories from anon;
revoke all on public.tags from anon;
grant select on public.categories to anon;
grant select on public.tags to anon;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.tags to authenticated;
