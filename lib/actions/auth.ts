"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { endSession, startSession } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { checkLoginLimit, clearFailedLogins, recordFailedLogin } from "@/lib/rate-limit";

export type LoginState = { error?: string };

const loginSchema = z.object({
  password: z.string().min(1, "กรุณากรอกรหัสผ่าน").max(200, "รหัสผ่านยาวเกินไป"),
});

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

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({ password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง" };

  const storedHash = process.env.APP_PASSWORD_HASH;
  if (!storedHash) return { error: "ระบบยังไม่ได้ตั้งค่ารหัสผ่าน (APP_PASSWORD_HASH)" };

  const ip = await clientIp();
  const limit = await checkLoginLimit(ip);
  if (limit.blocked) return { error: blockedMessage(limit.retryAfterMs) };

  const ok = await verifyPassword(parsed.data.password, storedHash);
  if (!ok) {
    await recordFailedLogin(ip);
    const remaining = limit.remaining - 1;
    if (remaining <= 0) return { error: blockedMessage(15 * 60 * 1000) };
    return { error: `รหัสผ่านไม่ถูกต้อง (เหลืออีก ${remaining} ครั้ง)` };
  }

  await clearFailedLogins(ip);
  await startSession();
  redirect("/sell");
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/login");
}
