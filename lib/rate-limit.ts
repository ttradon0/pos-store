import "server-only";
import { and, count, eq, gte, lt, min } from "drizzle-orm";
import { db } from "./db";
import { loginAttempts } from "./db/schema";

export const MAX_FAILED_ATTEMPTS = 5;
export const WINDOW_MS = 15 * 60 * 1000;

export type LoginLimit = { blocked: boolean; remaining: number; retryAfterMs: number };

/** ตรวจว่า IP นี้ login ผิดครบ 5 ครั้งใน 15 นาทีล่าสุดหรือยัง */
export async function checkLoginLimit(ip: string, now = new Date()): Promise<LoginLimit> {
  const since = new Date(now.getTime() - WINDOW_MS);
  const [row] = await db
    .select({ n: count(), oldest: min(loginAttempts.createdAt) })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.ip, ip), gte(loginAttempts.createdAt, since)));

  const n = row?.n ?? 0;
  const blocked = n >= MAX_FAILED_ATTEMPTS;
  const retryAfterMs =
    blocked && row?.oldest ? Math.max(0, row.oldest.getTime() + WINDOW_MS - now.getTime()) : 0;
  return { blocked, remaining: Math.max(0, MAX_FAILED_ATTEMPTS - n), retryAfterMs };
}

export async function recordFailedLogin(ip: string): Promise<void> {
  await db.insert(loginAttempts).values({ ip });
  // ล้างแถวเก่ากว่า 1 วัน ไม่ให้ตารางโตเรื่อยๆ
  await db
    .delete(loginAttempts)
    .where(lt(loginAttempts.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)));
}

export async function clearFailedLogins(ip: string): Promise<void> {
  await db.delete(loginAttempts).where(eq(loginAttempts.ip, ip));
}
