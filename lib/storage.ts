import "server-only";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const PRODUCT_IMAGE_BUCKET = "product-images";
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const ALLOWED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

let client: SupabaseClient | undefined;

/** client ฝั่ง server ด้วย service role (ข้าม RLS) — ห้ามใช้ฝั่ง browser */
function storageClient(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("ยังไม่ได้ตั้งค่า NEXT_PUBLIC_SUPABASE_URL หรือ SUPABASE_SERVICE_ROLE_KEY");
  }
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

/** ตรวจ magic bytes ว่าเป็นรูปจริง ไม่ใช่แค่เปลี่ยนนามสกุล */
function sniffImageType(bytes: Uint8Array): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
    return "image/png";
  const riff = String.fromCharCode(...bytes.slice(0, 4));
  const webp = String.fromCharCode(...bytes.slice(8, 12));
  if (riff === "RIFF" && webp === "WEBP") return "image/webp";
  return null;
}

export type ImageCheck = { ok: true } | { ok: false; error: string };

export function checkImageFile(file: File): ImageCheck {
  if (file.size === 0) return { ok: false, error: "ไฟล์รูปว่างเปล่า" };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "รูปต้องมีขนาดไม่เกิน 2MB" };
  if (!ALLOWED[file.type]) return { ok: false, error: "รองรับเฉพาะรูป JPG, PNG หรือ WebP" };
  return { ok: true };
}

/** อัปโหลดรูปสินค้า คืน public URL */
export async function uploadProductImage(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImageType(bytes);
  if (!type) throw new Error("ไฟล์นี้ไม่ใช่รูปภาพที่รองรับ");

  const path = `products/${randomUUID()}.${ALLOWED[type]}`;
  const storage = storageClient().storage.from(PRODUCT_IMAGE_BUCKET);
  const { error } = await storage.upload(path, bytes, {
    contentType: type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw new Error(`อัปโหลดรูปไม่สำเร็จ: ${error.message}`);
  return storage.getPublicUrl(path).data.publicUrl;
}

/** ลบรูปเก่าออกจาก Storage (ไม่ throw ถ้าลบไม่สำเร็จ เพราะไม่กระทบข้อมูลหลัก) */
export async function deleteProductImage(publicUrl: string | null | undefined): Promise<void> {
  if (!publicUrl) return;
  const marker = `/storage/v1/object/public/${PRODUCT_IMAGE_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return;
  const path = decodeURIComponent(publicUrl.slice(idx + marker.length));
  try {
    await storageClient().storage.from(PRODUCT_IMAGE_BUCKET).remove([path]);
  } catch (err) {
    console.error("ลบรูปเก่าไม่สำเร็จ", err);
  }
}
