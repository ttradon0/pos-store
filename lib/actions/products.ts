"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok, zodFail, type ActionResult } from "@/lib/action-result";
import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema";
import { parseBahtToSatang } from "@/lib/money";
import { checkImageFile, deleteProductImage, uploadProductImage } from "@/lib/storage";

const MAX_SATANG = 999_999_999; // ฿9,999,999.99

const bahtRequired = z
  .string()
  .trim()
  .min(1, "กรุณากรอกราคาขาย")
  .transform((v, ctx) => {
    const s = parseBahtToSatang(v);
    if (s === null || s > MAX_SATANG) {
      ctx.addIssue({ code: "custom", message: "ราคาต้องเป็นตัวเลข ทศนิยมไม่เกิน 2 ตำแหน่ง" });
      return z.NEVER;
    }
    return s;
  });

const bahtOptional = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    const s = parseBahtToSatang(v);
    if (s === null || s > MAX_SATANG) {
      ctx.addIssue({ code: "custom", message: "ราคาทุนต้องเป็นตัวเลข ทศนิยมไม่เกิน 2 ตำแหน่ง" });
      return z.NEVER;
    }
    return s;
  });

const productSchema = z.object({
  id: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.coerce.number().int().positive().optional(),
  ),
  name: z.string().trim().min(1, "กรุณากรอกชื่อสินค้า").max(100, "ชื่อสินค้ายาวได้ไม่เกิน 100 ตัวอักษร"),
  categoryId: z.coerce.number({ error: "กรุณาเลือกหมวด" }).int().positive("กรุณาเลือกหมวด"),
  price: bahtRequired,
  cost: bahtOptional,
  removeImage: z.enum(["0", "1"]).default("0"),
});

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

function revalidateAll() {
  revalidatePath("/products");
  revalidatePath("/categories");
  revalidatePath("/sell");
}

/** เพิ่มหรือแก้ไขสินค้า (มี id = แก้ไข) รับ FormData เพราะมีไฟล์รูป */
export async function saveProduct(formData: FormData): Promise<ActionResult> {
  await requireSession();

  const parsed = productSchema.safeParse({
    id: str(formData, "id"),
    name: str(formData, "name"),
    categoryId: str(formData, "categoryId"),
    price: str(formData, "price"),
    cost: str(formData, "cost"),
    removeImage: str(formData, "removeImage") || "0",
  });
  if (!parsed.success) return zodFail(parsed.error);
  const input = parsed.data;

  const image = formData.get("image");
  const newFile = image instanceof File && image.size > 0 ? image : null;
  if (newFile) {
    const check = checkImageFile(newFile);
    if (!check.ok) return fail(check.error, { image: check.error });
  }

  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, input.categoryId));
  if (!category) return fail("ไม่พบหมวดที่เลือก", { categoryId: "ไม่พบหมวดที่เลือก" });

  let existingImage: string | null = null;
  if (input.id) {
    const [existing] = await db
      .select({ imageUrl: products.imageUrl })
      .from(products)
      .where(eq(products.id, input.id));
    if (!existing) return fail("ไม่พบสินค้านี้");
    existingImage = existing.imageUrl;
  }

  let uploadedUrl: string | null = null;
  if (newFile) {
    try {
      uploadedUrl = await uploadProductImage(newFile);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "อัปโหลดรูปไม่สำเร็จ";
      return fail(msg, { image: msg });
    }
  }

  const imageUrl = uploadedUrl ?? (input.removeImage === "1" ? null : existingImage);
  const values = {
    name: input.name,
    categoryId: input.categoryId,
    priceSatang: input.price,
    costSatang: input.cost,
    imageUrl,
  };

  try {
    if (input.id) {
      await db.update(products).set(values).where(eq(products.id, input.id));
    } else {
      await db.insert(products).values(values);
    }
  } catch (err) {
    // บันทึก DB ไม่สำเร็จ → ลบรูปที่เพิ่งอัปโหลดทิ้ง
    await deleteProductImage(uploadedUrl);
    throw err;
  }

  // รูปเก่าถูกแทนที่หรือถูกเอาออก → ลบจาก Storage
  if (existingImage && existingImage !== imageUrl) await deleteProductImage(existingImage);

  revalidateAll();
  return ok();
}

export async function setProductActive(input: {
  id: number;
  active: boolean;
}): Promise<ActionResult> {
  await requireSession();
  const parsed = z
    .object({ id: z.number().int().positive(), active: z.boolean() })
    .safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const updated = await db
    .update(products)
    .set({ isActive: parsed.data.active })
    .where(eq(products.id, parsed.data.id))
    .returning({ id: products.id });
  if (updated.length === 0) return fail("ไม่พบสินค้านี้");
  revalidateAll();
  return ok();
}
