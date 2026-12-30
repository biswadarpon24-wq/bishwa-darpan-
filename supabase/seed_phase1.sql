-- ফেজ ১-এর প্রাথমিক তথ্য। 0004 চালানোর পরে একবার চালান (আবার চালালে কিছু দ্বিগুণ হয় না)।

-- সাইট সেটিংস (অ্যাডমিন প্যানেল থেকে পরে বদলানো যাবে)
insert into public.settings (key, value) values (
  'site',
  jsonb_build_object(
    'name', 'বিশ্বদর্পণ',
    'tagline', 'বিশ্বের প্রতিটা অধ্যায় দর্পণের পাতায়',
    'description', 'বিশ্বদর্পণ: বাংলাদেশ ও বিশ্বের সর্বশেষ খবর, রাজনীতি, অর্থনীতি, খেলা, বিনোদন ও আরও অনেক কিছু।',
    'logo_path', null,
    'footer_text', '',
    'contact_email', '',
    'facebook', '', 'youtube', '', 'x', '', 'instagram', '', 'tiktok', ''
  )
)
on conflict (key) do nothing;

-- নীতি ও তথ্য পেজ: শুরুতে অপ্রকাশিত। নিজে লিখে অ্যাডমিন থেকে "প্রকাশিত" করবেন।
insert into public.static_pages (slug, title, is_published, show_in_footer, sort_order, body) values
  ('about', 'আমাদের সম্পর্কে', false, true, 10,
   '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"এখানে আপনার প্রতিষ্ঠানের পরিচয় লিখুন।"}]}]}'),
  ('contact', 'যোগাযোগ', false, true, 20,
   '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"এখানে ঠিকানা, ইমেইল ও ফোন নম্বর লিখুন।"}]}]}'),
  ('privacy-policy', 'গোপনীয়তা নীতি', false, true, 30,
   '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"এখানে গোপনীয়তা নীতি লিখুন। প্রকাশের আগে একজন আইনজীবীর পরামর্শ নেওয়া ভালো।"}]}]}'),
  ('editorial-policy', 'সম্পাদকীয় নীতি', false, true, 40,
   '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"এখানে আপনাদের সম্পাদকীয় নীতিমালা লিখুন।"}]}]}'),
  ('corrections-policy', 'ভুল সংশোধন নীতি', false, true, 50,
   '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"এখানে ভুল সংশোধনের নিয়ম লিখুন।"}]}]}')
on conflict (slug) do nothing;
