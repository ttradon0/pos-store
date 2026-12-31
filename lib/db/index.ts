import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("ยังไม่ได้ตั้งค่า DATABASE_URL");

// เก็บ connection ไว้ใน globalThis เพื่อไม่ให้เปิดใหม่ทุกครั้งที่ hot reload ตอน dev
const globalForDb = globalThis as unknown as { pgClient?: postgres.Sql };

// Supabase pooler (transaction mode):
// - prepare: false  ปิด prepared statement
// - max_pipeline: 1 ห้ามส่งหลาย query ซ้อนใน connection เดียว (pipelining ทำให้ query ค้าง
//   เมื่อยิงพร้อมกันเกินจำนวน connection) — เกินแล้วให้รอคิวแทน
const client =
  globalForDb.pgClient ?? postgres(url, { prepare: false, max: 5, max_pipeline: 1 });
if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client;

export const db = drizzle(client, { schema, casing: "snake_case" });
export type Db = typeof db;
export { schema };
