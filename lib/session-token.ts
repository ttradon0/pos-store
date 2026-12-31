// สร้าง/ตรวจ token ของ session cookie (ใช้ทั้งใน proxy.ts และฝั่ง server)
// token = base64url(JSON payload) + "." + HMAC-SHA256
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "pos_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 วัน

type Payload = { iat: number; exp: number };

function signingKey(): Buffer {
  const secret = process.env.SESSION_SECRET;
  const passwordHash = process.env.APP_PASSWORD_HASH;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET ต้องยาวอย่างน้อย 32 ตัวอักษร");
  if (!passwordHash) throw new Error("ยังไม่ได้ตั้งค่า APP_PASSWORD_HASH");
  // ผูก key กับ hash รหัสผ่าน: เปลี่ยนรหัสผ่านเมื่อไร session เก่าทุกเครื่องหมดอายุทันที
  return createHmac("sha256", secret).update(passwordHash).digest();
}

function sign(data: string): string {
  return createHmac("sha256", signingKey()).update(data).digest("base64url");
}

export function createSessionToken(now = Date.now()): string {
  const iat = Math.floor(now / 1000);
  const payload: Payload = { iat, exp: iat + SESSION_MAX_AGE_SECONDS };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function verifySessionToken(token: string | undefined, now = Date.now()): boolean {
  if (!token) return false;
  const [data, sig, extra] = token.split(".");
  if (!data || !sig || extra !== undefined) return false;

  const expected = Buffer.from(sign(data), "base64url");
  const actual = Buffer.from(sig, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;

  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString()) as Payload;
    return typeof payload.exp === "number" && payload.exp > Math.floor(now / 1000);
  } catch {
    return false;
  }
}
