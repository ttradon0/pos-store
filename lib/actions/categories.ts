"use server";

import { asc, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok, zodFail, type ActionResult } from "@/lib/action-result";
import { requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema";

const nameSchema = z
  .string()
  .trim()
  .min(1, "กรุณากรอกชื่อหมวด")
  .max(50, "ชื่อหมวดยาวได้ไม่เกิน 50 ตัวอักษร");
const idSchema = z.coerce.number().int().positive();

function revalidateAll() {
  revalidatePath("/categories");
  revalidatePath("/products");
  revalidatePath("/sell");
}

async function nameTaken(name: string, exceptId?: number) {
  const rows = await db.select({ id: categories.id, name: categories.name }).from(categories);
  const key = name.toLocaleLowerCase("th");
  return rows.some((r) => r.id !== exceptId && r.name.toLocaleLowerCase("th") === key);
}

export async function createCategory(input: { name: string }): Promise<ActionResult> {
  await requireSession();
  const parsed = z.object({ name: nameSchema }).safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { name } = parsed.data;

  if (await nameTaken(name)) return fail("มีหมวดชื่อนี้อยู่แล้ว", { name: "มีหมวดชื่อนี้อยู่แล้ว" });

  const [{ n }] = await db.select({ n: count() }).from(categories);
  await db.insert(categories).values({ name, sortOrder: n });
  revalidateAll();
  return ok();
}

export async function renameCategory(input: { id: number; name: string }): Promise<ActionResult> {
  await requireSession();
  const parsed = z.object({ id: idSchema, name: nameSchema }).safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { id, name } = parsed.data;

  if (await nameTaken(name, id)) return fail("มีหมวดชื่อนี้อยู่แล้ว", { name: "มีหมวดชื่อนี้อยู่แล้ว" });

  const updated = await db
    .update(categories)
    .set({ name })
    .where(eq(categories.id, id))
    .returning({ id: categories.id });
  if (updated.length === 0) return fail("ไม่พบหมวดนี้");
  revalidateAll();
  return ok();
}

/** เลื่อนหมวดขึ้น/ลง 1 ตำแหน่ง แล้วเขียน sort_order ใหม่ให้เรียง 0..n-1 */
export async function moveCategory(input: {
  id: number;
  direction: "up" | "down";
}): Promise<ActionResult> {
  await requireSession();
  const parsed = z
    .object({ id: idSchema, direction: z.enum(["up", "down"]) })
    .safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { id, direction } = parsed.data;

  await db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: categories.id })
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.id))
      .for("update");
    const ids = rows.map((r) => r.id);
    const i = ids.indexOf(id);
    const j = direction === "up" ? i - 1 : i + 1;
    if (i === -1 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    for (const [index, catId] of ids.entries()) {
      await tx.update(categories).set({ sortOrder: index }).where(eq(categories.id, catId));
    }
  });
  revalidateAll();
  return ok();
}

export async function deleteCategory(input: { id: number }): Promise<ActionResult> {
  await requireSession();
  const parsed = z.object({ id: idSchema }).safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { id } = parsed.data;

  const [{ n }] = await db
    .select({ n: count() })
    .from(products)
    .where(eq(products.categoryId, id));
  if (n > 0) return fail(`ลบไม่ได้ เพราะยังมีสินค้าในหมวดนี้ ${n} รายการ`);

  const deleted = await db
    .delete(categories)
    .where(eq(categories.id, id))
    .returning({ id: categories.id });
  if (deleted.length === 0) return fail("ไม่พบหมวดนี้");
  revalidateAll();
  return ok();
}
