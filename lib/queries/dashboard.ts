import "server-only";
import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { categories, products, saleItems, sales } from "@/lib/db/schema";
import { TIME_ZONE, eachDay, type DateRange, type LocalDate } from "@/lib/date-range";

// ทุกตัวเลขนับเฉพาะบิล status = 'completed' (ไม่นับบิลที่ยกเลิก)

const inRange = (range: DateRange) =>
  and(
    eq(sales.status, "completed"),
    gte(sales.createdAt, range.start),
    lt(sales.createdAt, range.end),
  );

const num = (v: unknown) => Number(v ?? 0);

export type Summary = {
  revenueSatang: number;
  billCount: number;
  avgBillSatang: number;
  profitSatang: number;
  /** จำนวนรายการขายที่ไม่มีราคาทุน (ไม่ถูกนับในกำไร) */
  uncostedLines: number;
};

export async function getSummary(range: DateRange): Promise<Summary> {
  await connection();
  const [bills] = await db
    .select({
      revenue: sql<string>`coalesce(sum(${sales.totalSatang}), 0)`,
      count: sql<string>`count(*)`,
    })
    .from(sales)
    .where(inRange(range));

  const [items] = await db
    .select({
      profit: sql<string>`coalesce(sum(${saleItems.lineTotalSatang} - ${saleItems.unitCostSatang}::bigint * ${saleItems.quantity}) filter (where ${saleItems.unitCostSatang} is not null), 0)`,
      uncosted: sql<string>`count(*) filter (where ${saleItems.unitCostSatang} is null)`,
    })
    .from(saleItems)
    .innerJoin(sales, eq(sales.id, saleItems.saleId))
    .where(inRange(range));

  const revenueSatang = num(bills?.revenue);
  const billCount = num(bills?.count);
  return {
    revenueSatang,
    billCount,
    // ปัดเป็นสตางค์เต็ม (หารจำนวนเต็ม)
    avgBillSatang: billCount > 0 ? Math.round(revenueSatang / billCount) : 0,
    profitSatang: num(items?.profit),
    uncostedLines: num(items?.uncosted),
  };
}

export type SeriesPoint = { key: string; label: string; revenueSatang: number; bills: number };

/** ยอดขายรายวัน (หรือรายชั่วโมงถ้าเลือกวันเดียว) เติมช่วงที่ไม่มียอดเป็น 0 */
export async function getSalesSeries(range: DateRange): Promise<{
  unit: "day" | "hour";
  points: SeriesPoint[];
}> {
  await connection();
  const local = sql`(${sales.createdAt} at time zone ${TIME_ZONE})`;

  if (range.days === 1) {
    const rows = await db
      .select({
        hour: sql<number>`extract(hour from ${local})::int`,
        revenue: sql<string>`sum(${sales.totalSatang})`,
        bills: sql<string>`count(*)`,
      })
      .from(sales)
      .where(inRange(range))
      .groupBy(sql`1`);
    const byHour = new Map(rows.map((r) => [num(r.hour), r]));
    return {
      unit: "hour",
      points: Array.from({ length: 24 }, (_, h) => ({
        key: String(h),
        label: `${String(h).padStart(2, "0")}:00`,
        revenueSatang: num(byHour.get(h)?.revenue),
        bills: num(byHour.get(h)?.bills),
      })),
    };
  }

  const rows = await db
    .select({
      day: sql<LocalDate>`to_char(${local}, 'YYYY-MM-DD')`,
      revenue: sql<string>`sum(${sales.totalSatang})`,
      bills: sql<string>`count(*)`,
    })
    .from(sales)
    .where(inRange(range))
    .groupBy(sql`1`);
  const byDay = new Map(rows.map((r) => [r.day, r]));
  return {
    unit: "day",
    points: eachDay(range).map((day) => ({
      key: day,
      label: day,
      revenueSatang: num(byDay.get(day)?.revenue),
      bills: num(byDay.get(day)?.bills),
    })),
  };
}

export type TopProduct = {
  productId: number;
  name: string;
  quantity: number;
  revenueSatang: number;
};

export async function getTopProducts(range: DateRange, limit = 10): Promise<TopProduct[]> {
  await connection();
  const qty = sql<string>`sum(${saleItems.quantity})`;
  const revenue = sql<string>`sum(${saleItems.lineTotalSatang})`;
  const rows = await db
    .select({
      productId: saleItems.productId,
      // ชื่อปัจจุบันของสินค้า (ถ้าเคยเปลี่ยนชื่อ จะรวมยอดเป็นรายการเดียว)
      name: products.name,
      quantity: qty,
      revenue,
    })
    .from(saleItems)
    .innerJoin(sales, eq(sales.id, saleItems.saleId))
    .innerJoin(products, eq(products.id, saleItems.productId))
    .where(inRange(range))
    .groupBy(saleItems.productId, products.name)
    .orderBy(desc(qty), desc(revenue))
    .limit(limit);
  return rows.map((r) => ({
    productId: r.productId,
    name: r.name,
    quantity: num(r.quantity),
    revenueSatang: num(r.revenue),
  }));
}

export type CategorySales = { categoryId: number; name: string; revenueSatang: number };

export async function getSalesByCategory(range: DateRange): Promise<CategorySales[]> {
  await connection();
  const revenue = sql<string>`sum(${saleItems.lineTotalSatang})`;
  const rows = await db
    .select({ categoryId: categories.id, name: categories.name, revenue })
    .from(saleItems)
    .innerJoin(sales, eq(sales.id, saleItems.saleId))
    .innerJoin(products, eq(products.id, saleItems.productId))
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(inRange(range))
    .groupBy(categories.id, categories.name)
    .orderBy(desc(revenue));
  return rows.map((r) => ({ categoryId: r.categoryId, name: r.name, revenueSatang: num(r.revenue) }));
}

export type BillItem = {
  id: number;
  productName: string;
  unitPriceSatang: number;
  quantity: number;
  lineTotalSatang: number;
};

export type RecentBill = {
  id: number;
  createdAt: Date;
  itemCount: number;
  totalSatang: number;
  status: "completed" | "voided";
  voidedAt: Date | null;
  items: BillItem[];
};

/** บิลล่าสุดในช่วงเวลา (รวมบิลที่ยกเลิก เพื่อให้เห็นสถานะ) */
export async function getRecentBills(range: DateRange, limit = 20): Promise<RecentBill[]> {
  await connection();
  const bills = await db
    .select()
    .from(sales)
    .where(and(gte(sales.createdAt, range.start), lt(sales.createdAt, range.end)))
    .orderBy(desc(sales.createdAt), desc(sales.id))
    .limit(limit);
  if (bills.length === 0) return [];

  const items = await db
    .select({
      id: saleItems.id,
      saleId: saleItems.saleId,
      productName: saleItems.productName,
      unitPriceSatang: saleItems.unitPriceSatang,
      quantity: saleItems.quantity,
      lineTotalSatang: saleItems.lineTotalSatang,
    })
    .from(saleItems)
    .where(inArray(saleItems.saleId, bills.map((b) => b.id)))
    .orderBy(saleItems.id);

  const bySale = new Map<number, BillItem[]>();
  for (const { saleId, ...item } of items) {
    const list = bySale.get(saleId) ?? [];
    list.push(item);
    bySale.set(saleId, list);
  }
  return bills.map((b) => ({
    id: b.id,
    createdAt: b.createdAt,
    itemCount: b.itemCount,
    totalSatang: b.totalSatang,
    status: b.status,
    voidedAt: b.voidedAt,
    items: bySale.get(b.id) ?? [],
  }));
}
