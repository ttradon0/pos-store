import "server-only";
import { headers } from "next/headers";
import { z } from "zod";
import { verifyPassword } from "./password";
import { checkLoginLimit, clearFailedLogins, recordFailedLogin } from "./rate-limit";

export type PasswordCheck = { ok: true } | { ok: false; error: string };

const passwordSchema = z.string().min(1, "กรุณากรอกรหัสผ่าน").max(200, "รหัสผ่านยาวเกินไป");

async function clientIp(): Promise<string> {
  const h = await headers();
  // Vercel ตั้ง x-forwarded-for ให้เสมอ ค่าแรกคือ IP ของผู้ใช้
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}

function blockedMessage(retryAfterMs: number) {
  const minutes = Math.max(1, Math.ceil(retryAfterMs / 60000));
  return `ใส่รหัสผ่านผิดหลายครั้งเกินไป กรุณารออีก ${minutes} นาที`;
}

/** ตรวจรหัสผ่านพร้อมจำกัดจำนวนครั้ง ใช้ร่วมกันทั้งหน้า login ของเว็บและ API */
export async function checkPassword(input: unknown): Promise<PasswordCheck> {
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง" };
  }

  const storedHash = process.env.APP_PASSWORD_HASH;
  if (!storedHash) return { ok: false, error: "ระบบยังไม่ได้ตั้งค่ารหัสผ่าน (APP_PASSWORD_HASH)" };

  const ip = await clientIp();
  const limit = await checkLoginLimit(ip);
  if (limit.blocked) return { ok: false, error: blockedMessage(limit.retryAfterMs) };

  if (!(await verifyPassword(parsed.data, storedHash))) {
    await recordFailedLogin(ip);
    const remaining = limit.remaining - 1;
    if (remaining <= 0) return { ok: false, error: blockedMessage(15 * 60 * 1000) };
    return { ok: false, error: `รหัสผ่านไม่ถูกต้อง (เหลืออีก ${remaining} ครั้ง)` };
  }

  await clearFailedLogins(ip);
  return { ok: true };
}
