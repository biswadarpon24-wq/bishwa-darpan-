-- প্রাথমিক ক্যাটাগরি। 0001–0003 চালানোর পরে চালান। আবার চালালে কিছু দ্বিগুণ হয় না।
-- নাম ও ক্রম পরে অ্যাডমিন প্যানেল থেকে বদলানো যাবে।

insert into public.categories (name, slug, sort_order) values
  ('জাতীয়',       'national',      10),
  ('রাজনীতি',      'politics',      20),
  ('অর্থনীতি',     'economy',       30),
  ('আন্তর্জাতিক',  'international', 40),
  ('খেলা',         'sports',        50),
  ('বিনোদন',       'entertainment', 60),
  ('প্রযুক্তি',    'technology',    70),
  ('স্বাস্থ্য',    'health',        80),
  ('শিক্ষা',       'education',     90),
  ('মতামত',        'opinion',      100),
  ('লাইফস্টাইল',   'lifestyle',    110),
  ('চাকরি',        'jobs',         120),
  ('ধর্ম',         'religion',     130),
  ('জেলার খবর',    'districts',    140)
on conflict (slug) do nothing;
