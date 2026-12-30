-- ধাপ ২ক (১/৩): রোল ও প্রোফাইল
-- Supabase ড্যাশবোর্ডের SQL Editor-এ একবারই চালান। আবার চালালে "already exists" ত্রুটি আসবে, সেটি স্বাভাবিক।

-- কর্মী ও পাঠকের রোল
create type public.app_role as enum (
  'super_admin',   -- সুপার অ্যাডমিন: সবকিছু
  'admin',         -- অ্যাডমিন
  'editor',        -- সম্পাদক
  'sub_editor',    -- সহকারী সম্পাদক (ফেজ ২-এ আলাদা ক্ষমতা পাবেন)
  'reporter',      -- প্রতিবেদক / লেখক
  'photo_editor',  -- ফটো/ভিডিও এডিটর (ফেজ ২)
  'moderator',     -- কমেন্ট মডারেটর (ফেজ ২)
  'ad_manager',    -- বিজ্ঞাপন ব্যবস্থাপক (ফেজ ৩)
  'reader'         -- সাধারণ নিবন্ধিত পাঠক
);

-- প্রতিটি লগইন-ইউজারের একটি প্রোফাইল (Supabase-এর auth.users-এর সঙ্গে যুক্ত)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  role public.app_role not null default 'reader',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS চালু: নিয়ম না দিলে কেউ কিছুই দেখতে বা বদলাতে পারে না
alter table public.profiles enable row level security;

-- ---------- রোল যাচাইয়ের সহায়ক ফাংশন ----------

create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
    and p.is_active
$$;

-- সুপার অ্যাডমিন বা অ্যাডমিন
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() in ('super_admin', 'admin'), false)
$$;

-- সম্পাদকীয় ক্ষমতা: সুপার অ্যাডমিন, অ্যাডমিন বা সম্পাদক
create or replace function public.is_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() in ('super_admin', 'admin', 'editor'), false)
$$;

-- খবর লিখতে পারেন এমন রোল
create or replace function public.can_write_articles()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    public.current_app_role() in ('super_admin', 'admin', 'editor', 'sub_editor', 'reporter'),
    false
  )
$$;

-- যেকোনো কর্মী (পাঠক নয়)
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() <> 'reader', false)
$$;

-- ---------- নতুন ইউজার তৈরি হলে স্বয়ংক্রিয় প্রোফাইল (সবসময় reader রোল) ----------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- নিজে নিজের রোল বাড়িয়ে নেওয়া ঠেকানোর পাহারা ----------
-- ডাটাবেস সরাসরি (SQL Editor / সার্ভারের গোপন চাবি) ব্যবহার করলে auth.uid() ফাঁকা থাকে, তখন বাধা নেই।

create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null then
    if (new.role is distinct from old.role or new.is_active is distinct from old.is_active)
       and not public.is_admin() then
      raise exception 'রোল বা অ্যাকাউন্টের অবস্থা বদলানোর অনুমতি আপনার নেই';
    end if;

    if new.role is distinct from old.role
       and (new.role = 'super_admin' or old.role = 'super_admin')
       and public.current_app_role() is distinct from 'super_admin' then
      raise exception 'সুপার অ্যাডমিন রোল শুধু সুপার অ্যাডমিন বদলাতে পারেন';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_protect_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- ---------- RLS নিয়ম ----------

create policy "profiles: read own"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: staff read all"
  on public.profiles for select to authenticated
  using (public.is_staff());

create policy "profiles: update own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "profiles: admins update all"
  on public.profiles for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- নতুন প্রোফাইল শুধু ট্রিগার বানায়; ক্লায়েন্ট insert/delete করতে পারে না

revoke all on public.profiles from anon;
grant select, update on public.profiles to authenticated;
