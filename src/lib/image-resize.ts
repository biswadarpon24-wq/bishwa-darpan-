// ছবি আপলোডের আগে ব্রাউজারেই ছোট করা (সর্বোচ্চ ১৬০০ পিক্সেল), যাতে স্টোরেজ ও ব্যান্ডউইথ বাঁচে
export type PreparedImage = {
  blob: Blob;
  width: number;
  height: number;
  mime: string;
  ext: string;
};

const MAX_SIDE = 1600;
const MAX_BYTES = 5 * 1024 * 1024;

export async function prepareImage(file: File): Promise<PreparedImage> {
  if (!file.type.startsWith("image/")) {
    throw new Error("শুধু ছবি আপলোড করা যায়");
  }

  // GIF অ্যানিমেশন নষ্ট না করতে অপরিবর্তিত রাখা হয়
  if (file.type === "image/gif") {
    if (file.size > MAX_BYTES) throw new Error("GIF ৫ MB-এর বেশি হতে পারবে না");
    const bitmap = await createImageBitmap(file);
    const result = {
      blob: file as Blob,
      width: bitmap.width,
      height: bitmap.height,
      mime: "image/gif",
      ext: "gif",
    };
    bitmap.close();
    return result;
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("ছবি প্রসেস করা যায়নি");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const toBlob = (type: string, quality?: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

  let blob = await toBlob("image/webp", 0.82);
  let mime = "image/webp";
  let ext = "webp";

  if (!blob || blob.type !== "image/webp") {
    // কিছু ব্রাউজার WebP বানাতে পারে না। PNG হলে স্বচ্ছতা (লোগোর জন্য) রাখতে PNG-ই রাখা হয়।
    if (file.type === "image/png") {
      blob = await toBlob("image/png");
      mime = "image/png";
      ext = "png";
    }
    if (!blob || blob.size > MAX_BYTES || blob.type !== "image/png") {
      blob = await toBlob("image/jpeg", 0.85);
      mime = "image/jpeg";
      ext = "jpg";
    }
  }

  if (!blob) throw new Error("ছবি প্রসেস করা যায়নি");
  if (blob.size > MAX_BYTES) throw new Error("ছবি ৫ MB-এর বেশি। ছোট ছবি দিন");

  return { blob, width, height, mime, ext };
}
