"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok, zodFail, type ActionResult } from "@/lib/action-result";
import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { products, saleItems, sales } from "@/lib/db/schema";

const MAX_INT4 = 2_147_483_647;

const createSaleSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z
          .number()
          .int("จำนวนต้องเป็นจำนวนเต็ม")
          .min(1, "จำนวนต้องมากกว่า 0")
          .max(9999, "จำนวนต่อรายการต้องไม่เกิน 9,999"),
      }),
    )
    .min(1, "ตะกร้ายังว่างอยู่")
    .max(500, "รายการในบิลมากเกินไป"),
});

export type CreateSaleInput = z.input<typeof createSaleSchema>;
export type CreatedSale = { saleId: number; totalSatang: number; itemCount: number };

/**
 * บันทึกการขาย — รับแค่ productId + จำนวนจาก client
 * ราคา/ราคาทุน/ชื่อ ดึงจาก DB ใหม่เสมอ แล้วบันทึก sales + sale_items ใน transaction เดียว
 */
export async function createSale(input: CreateSaleInput): Promise<ActionResult<CreatedSale>> {
  await requireSession();
  const parsed = createSaleSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  // รวมรายการที่ productId ซ้ำกัน
  const qtyById = new Map<number, number>();
  for (const { productId, quantity } of parsed.data.items) {
    qtyById.set(productId, (qtyById.get(productId) ?? 0) + quantity);
  }
  const ids = [...qtyById.keys()];

  return db.transaction(async (tx) => {
    const rows = await tx
      .select({
        id: products.id,
        name: products.name,
        priceSatang: products.priceSatang,
        costSatang: products.costSatang,
      })
      .from(products)
      .where(and(inArray(products.id, ids), eq(products.isActive, true)));

    if (rows.length !== ids.length) {
      return fail("สินค้าบางรายการถูกปิดการขายหรือไม่มีแล้ว กรุณารีเฟรชหน้าแล้วลองใหม่");
    }

    let totalSatang = 0;
    let itemCount = 0;
    const lines = rows.map((p) => {
      const quantity = qtyById.get(p.id)!;
      const lineTotalSatang = p.priceSatang * quantity;
      totalSatang += lineTotalSatang;
      itemCount += quantity;
      return {
        productId: p.id,
        productName: p.name,
        unitPriceSatang: p.priceSatang,
        unitCostSatang: p.costSatang,
        quantity,
        lineTotalSatang,
      };
    });

    if (!Number.isSafeInteger(totalSatang) || totalSatang > MAX_INT4) {
      return fail("ยอดรวมสูงเกินกว่าที่ระบบรองรับ");
    }

    const [sale] = await tx
      .insert(sales)
      .values({ totalSatang, itemCount })
      .returning({ id: sales.id });
    await tx.insert(saleItems).values(lines.map((l) => ({ ...l, saleId: sale.id })));

    revalidatePath("/dashboard");
    return ok({ saleId: sale.id, totalSatang, itemCount });
  });
}

/** ยกเลิกบิล: เปลี่ยน status เป็น voided (ไม่ลบข้อมูลจริง) */
export async function voidSale(input: { id: number }): Promise<ActionResult> {
  await requireSession();
  const parsed = z.object({ id: z.number().int().positive() }).safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const updated = await db
    .update(sales)
    .set({ status: "voided", voidedAt: new Date() })
    .where(and(eq(sales.id, parsed.data.id), eq(sales.status, "completed")))
    .returning({ id: sales.id });
  if (updated.length === 0) return fail("ไม่พบบิลนี้ หรือบิลถูกยกเลิกไปแล้ว");

  revalidatePath("/dashboard");
  return ok();
}
