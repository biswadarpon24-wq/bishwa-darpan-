export type MediaItem = {
  id: number;
  path: string;
  caption: string | null;
  credit: string | null;
  alt: string | null;
  width: number | null;
  height: number | null;
};

// ছবির পূর্ণ ঠিকানা। ডাটাবেসে শুধু পথ থাকে, তাই ছবি অন্য জায়গায় (যেমন Cloudflare R2) সরালে
// শুধু NEXT_PUBLIC_MEDIA_BASE_URL বদলালেই চলবে।
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base =
    process.env.NEXT_PUBLIC_MEDIA_BASE_URL ||
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media`;
  const encoded = path
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
  return `${base.replace(/\/$/, "")}/${encoded}`;
}
