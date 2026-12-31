/**
 * ใส่ข้อมูลตัวอย่าง: หมวด 5 หมวด และสินค้า 22 รายการ
 * รัน: npm run db:seed   (ข้ามถ้ามีหมวดอยู่แล้ว)
 */
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { parseBahtToSatang } from "../lib/money";
import * as schema from "../lib/db/schema";

config({ path: ".env.local" });

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("ยังไม่ได้ตั้งค่า DATABASE_URL ใน .env.local");
  process.exit(1);
}

const satang = (baht: string) => {
  const v = parseBahtToSatang(baht);
  if (v === null) throw new Error(`ราคาไม่ถูกต้อง: ${baht}`);
  return v;
};

// [ชื่อ, ราคาขาย, ราคาทุน | null]
const catalog: Record<string, [string, string, string | null][]> = {
  เครื่องดื่ม: [
    ["น้ำดื่ม 600 มล.", "7", "5.50"],
    ["โค้ก กระป๋อง 325 มล.", "17", "14"],
    ["เป๊ปซี่ 1.45 ลิตร", "30", "25"],
    ["นม UHT รสจืด 200 มล.", "12", "10"],
    ["กาแฟกระป๋อง 180 มล.", "15", "12.50"],
  ],
  ขนม: [
    ["มันฝรั่งทอดกรอบ 48 ก.", "20", "16"],
    ["ปลาเส้นทาโร่ 25 ก.", "10", "8"],
    ["บิสกิตแท่งเคลือบช็อกโกแลต", "20", "16.50"],
    ["ขนมปังกรอบ 4 ชิ้น", "5", null],
  ],
  ของใช้: [
    ["สบู่ก้อน 70 ก.", "20", "16"],
    ["ยาสีฟัน 150 ก.", "59", "48"],
    ["ผงซักฟอก 800 ก.", "79", null],
    ["กระดาษทิชชู่ 6 ม้วน", "69", "55"],
  ],
  เครื่องปรุง: [
    ["น้ำปลา 700 มล.", "32", "27"],
    ["ซีอิ๊วขาว 300 มล.", "38", "32"],
    ["น้ำตาลทราย 1 กก.", "28", "24"],
    ["ผงชูรส 75 ก.", "12", "10"],
  ],
  อาหารแห้ง: [
    ["บะหมี่กึ่งสำเร็จรูป ต้มยำกุ้ง", "7", "6"],
    ["ข้าวหอมมะลิ 5 กก.", "189", "165"],
    ["ปลากระป๋องซอสมะเขือเทศ", "22", "18.50"],
    ["วุ้นเส้น 40 ก.", "10", null],
    ["ไข่ไก่ เบอร์ 2 (10 ฟอง)", "45", "38"],
  ],
};

async function main() {
  const client = postgres(url!, { prepare: false, max: 1 });
  const db = drizzle(client, { schema });
  try {
    const existing = await db.select({ id: schema.categories.id }).from(schema.categories).limit(1);
    if (existing.length > 0) {
      console.log("มีข้อมูลหมวดอยู่แล้ว ข้ามการ seed");
      return;
    }

    await db.transaction(async (tx) => {
      const names = Object.keys(catalog);
      const cats = await tx
        .insert(schema.categories)
        .values(names.map((name, i) => ({ name, sortOrder: i })))
        .returning();

      const rows = cats.flatMap((c) =>
        catalog[c.name].map(([name, price, cost]) => ({
          name,
          categoryId: c.id,
          priceSatang: satang(price),
          costSatang: cost === null ? null : satang(cost),
        })),
      );
      await tx.insert(schema.products).values(rows);
      console.log(`เพิ่ม ${cats.length} หมวด และ ${rows.length} สินค้าแล้ว`);
    });
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
