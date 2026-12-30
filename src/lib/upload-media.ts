import { createClient } from "@/lib/supabase/client";
import { prepareImage } from "@/lib/image-resize";
import type { MediaItem } from "@/lib/media";

// ব্রাউজার থেকে ছবি ছোট করে Storage-এ আপলোড এবং লাইব্রেরির তালিকায় যোগ করা
export async function uploadImage(
  file: File,
  meta?: { caption?: string; credit?: string },
): Promise<MediaItem> {
  const prepared = await prepareImage(file);
  const supabase = createClient();

  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const path = `${now.getUTCFullYear()}/${month}/${crypto.randomUUID()}.${prepared.ext}`;

  const { error: uploadError } = await supabase.storage
    .from("media")
    .upload(path, prepared.blob, {
      contentType: prepared.mime,
      cacheControl: "31536000",
      upsert: false,
    });
  if (uploadError) {
    throw new Error("আপলোড হয়নি: " + uploadError.message);
  }

  const { data, error } = await supabase
    .from("media")
    .insert({
      path,
      caption: meta?.caption?.trim() || null,
      credit: meta?.credit?.trim() || null,
      width: prepared.width,
      height: prepared.height,
      size_bytes: prepared.blob.size,
      mime_type: prepared.mime,
    })
    .select("id, path, caption, credit, alt, width, height")
    .single();

  if (error || !data) {
    await supabase.storage.from("media").remove([path]);
    throw new Error("ছবির তথ্য সংরক্ষণ হয়নি। আপনার আপলোডের অনুমতি আছে কিনা দেখুন");
  }

  return data as MediaItem;
}
