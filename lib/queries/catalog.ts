import "server-only";
import { asc, count, eq, getTableColumns } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema";

// ข้อมูลอ่านสดทุก request (เรียก connection() เพื่อไม่ให้ถูก prerender ตอน build)

export type CategoryWithCount = {
  id: number;
  name: string;
  sortOrder: number;
  productCount: number;
};

export async function listCategoriesWithCounts(): Promise<CategoryWithCount[]> {
  await connection();
  return db
    .select({
      id: categories.id,
      name: categories.name,
      sortOrder: categories.sortOrder,
      productCount: count(products.id),
    })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(asc(categories.sortOrder), asc(categories.id));
}

export type ProductRow = typeof products.$inferSelect & { categoryName: string };

export async function listProducts(): Promise<ProductRow[]> {
  await connection();
  return db
    .select({ ...getTableColumns(products), categoryName: categories.name })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .orderBy(asc(categories.sortOrder), asc(products.name));
}

export type SellProduct = {
  id: number;
  name: string;
  priceSatang: number;
  imageUrl: string | null;
  categoryId: number;
  categoryName: string;
};

/** สินค้าที่เปิดขายอยู่ สำหรับหน้าขาย */
export async function listSellableProducts(): Promise<SellProduct[]> {
  await connection();
  return db
    .select({
      id: products.id,
      name: products.name,
      priceSatang: products.priceSatang,
      imageUrl: products.imageUrl,
      categoryId: products.categoryId,
      categoryName: categories.name,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(eq(products.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(products.name));
}
