# সেটআপ নোট

## Netlify Environment variables
| নাম | কী | কোথায় পাবেন |
|---|---|---|
| NEXT_PUBLIC_SUPABASE_URL | Project URL | Supabase → Project Settings → API |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Publishable key | একই জায়গা |
| SUPABASE_SECRET_KEY | Secret key (গোপন) | একই জায়গা। কখনো GitHub বা চ্যাটে দেবেন না |
| NEXT_PUBLIC_SITE_URL | নিজস্ব ডোমেইন (https://…) | ডোমেইন কেনার পর |
| NEXT_PUBLIC_MEDIA_BASE_URL | (ঐচ্ছিক) ছবি অন্য জায়গায় সরালে নতুন মূল ঠিকানা | পরে লাগলে |

NEXT_PUBLIC_ দিয়ে শুরু হওয়া মান বদলালে সাইট আবার ডিপ্লয় করতে হয়।

## বান্ডিল আপলোড
রিপোর মূল ফোল্ডারে `bundle-X.zip` আপলোড করলে GitHub Action ফাইলগুলো খুলে বসিয়ে দেয়।
