// ই-পেপারের PDF-এর পূর্ণ ঠিকানা (epaper বাকেট)
export function epaperUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const encoded = path.split("/").map((p) => encodeURIComponent(p)).join("/");
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/epaper/${encoded}`;
}
