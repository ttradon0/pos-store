import { saveProduct } from "@/lib/actions/products";
import { json, unauthorized } from "@/lib/api/respond";

/** เพิ่ม/แก้ไขสินค้า (multipart: id, name, categoryId, price, cost, removeImage, image) */
export async function POST(request: Request) {
  const denied = await unauthorized();
  if (denied) return denied;
  const form = await request.formData().catch(() => null);
  if (!form) return json({ ok: false, error: "ข้อมูลไม่ถูกต้อง" });
  return json(await saveProduct(form));
}
