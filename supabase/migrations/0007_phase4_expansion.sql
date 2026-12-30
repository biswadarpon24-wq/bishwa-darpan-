-- ফেজ ৪: সম্প্রসারণ
-- ইংরেজি সংস্করণ (অনুবাদ), ই-পেপার, সহায়তা/দান (হাতে-যাচাই), AI সহায়তার দৈনিক সীমা।
-- 0006 চালানোর পরে Supabase SQL Editor-এ একবারই চালান।

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------- ১) ইংরেজি অনুবাদ ----------
create table public.article_translations (
  article_id bigint not null references public.articles (id) on delete cascade,
  lang text not null check (lang in ('en')),
  title text not null check (char_length(title) between 1 and 300),
  summary text check (summary is null or char_length(summary) <= 600),
  body jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  slug text not null check (char_length(slug) between 1 and 200),
  is_published boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  primary key (article_id, lang)
);

create trigger article_translations_updated
  before update on public.article_translations
  for each row execute function public.set_updated_at();

alter table public.article_translations enable row level security;

-- পাঠক: প্রকাশিত অনুবাদ, যদি মূল খবরও প্রকাশিত (খবরের নিজের RLS-এর মাধ্যমে যাচাই হয়)
create policy "article_translations: public read published"
  on public.article_translations for select to anon, authenticated
  using (
    is_published
    and exists (select 1 from public.articles a where a.id = article_translations.article_id)
  );

create policy "article_translations: editors manage"
  on public.article_translations for all to authenticated
  using (
    public.is_editor()
    or exists (
      select 1 from public.articles a
      where a.id = article_translations.article_id and public.is_scoped_editor_for(a.category_id)
    )
  )
  with check (
    public.is_editor()
    or exists (
      select 1 from public.articles a
      where a.id = article_translations.article_id and public.is_scoped_editor_for(a.category_id)
    )
  );

revoke all on public.article_translations from anon;
grant select on public.article_translations to anon;
grant select, insert, update, delete on public.article_translations to authenticated;

-- ---------- ২) ই-পেপার ----------
create table public.epapers (
  id bigint generated always as identity primary key,
  edition_date date not null unique,
  title text not null check (char_length(title) between 1 and 200),
  pdf_path text not null,
  cover_path text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.epapers enable row level security;

create policy "epapers: public read published"
  on public.epapers for select to anon, authenticated using (is_published);

create policy "epapers: editors manage"
  on public.epapers for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

revoke all on public.epapers from anon;
grant select on public.epapers to anon;
grant select, insert, update, delete on public.epapers to authenticated;

-- PDF-এর বাকেট: সবাই পড়তে পারে, আপলোড/মোছা শুধু সম্পাদকীয় রোল। সর্বোচ্চ ৩০ MB।
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('epaper', 'epaper', true, 31457280, array['application/pdf'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "epaper bucket: editors upload"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'epaper' and public.is_editor());

create policy "epaper bucket: editors delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'epaper' and public.is_editor());

-- ---------- ৩) সহায়তা/দান (গেটওয়ে নেই; পাঠক লেনদেনের আইডি জানান, অ্যাডমিন হাতে যাচাই করেন) ----------
create table public.donations (
  id bigint generated always as identity primary key,
  donor_name text check (donor_name is null or char_length(donor_name) <= 100),
  amount numeric(12, 2) not null check (amount > 0 and amount <= 10000000),
  method text not null check (method in ('bkash', 'nagad', 'rocket', 'bank', 'other')),
  txn_id text not null check (char_length(txn_id) between 4 and 60),
  phone text check (phone is null or char_length(phone) <= 30),
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now(),
  verified_by uuid references public.profiles (id) on delete set null,
  verified_at timestamptz
);

create unique index donations_txn_idx on public.donations (method, lower(txn_id));

alter table public.donations enable row level security;

create policy "donations: admins manage"
  on public.donations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke all on public.donations from anon;
grant select, update, delete on public.donations to authenticated;

-- ---------- ৪) AI সহায়তার দৈনিক সীমা (খরচ নিয়ন্ত্রণ) ----------
create table public.ai_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  calls integer not null default 0,
  primary key (user_id, day)
);

alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

create or replace function public.ai_use_quota(p_limit integer default 30)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  today date := (now() at time zone 'Asia/Dhaka')::date;
  used integer;
begin
  if uid is null or not public.is_staff() then
    return false;
  end if;

  insert into public.ai_usage as u (user_id, day, calls)
  values (uid, today, 1)
  on conflict (user_id, day) do update set calls = u.calls + 1
  returning u.calls into used;

  if used > p_limit then
    update public.ai_usage set calls = calls - 1 where user_id = uid and day = today;
    return false;
  end if;
  return true;
end;
$$;

grant execute on function public.ai_use_quota(integer) to authenticated;
revoke execute on function public.ai_use_quota(integer) from anon, public;

-- ---------- ৫) অডিট ----------
create trigger audit_epapers after insert or update or delete on public.epapers
  for each row execute function public.audit_trigger();
create trigger audit_donations after update or delete on public.donations
  for each row execute function public.audit_trigger();
create trigger audit_translations after insert or update or delete on public.article_translations
  for each row execute function public.audit_trigger();
