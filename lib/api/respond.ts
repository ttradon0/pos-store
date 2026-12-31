import "server-only";
import type { ActionResult } from "@/lib/action-result";
import { bearerToken } from "@/lib/auth";
import { verifySessionToken } from "@/lib/session-token";

export function json(result: ActionResult<unknown>, status = result.ok ? 200 : 400): Response {
  return Response.json(result, { status, headers: { "Cache-Control": "no-store" } });
}

/** API รับเฉพาะ Bearer token (ไม่ใช้ cookie จึงยิงข้ามเว็บไม่ได้) คืน Response 401 ถ้าไม่ผ่าน */
export async function unauthorized(): Promise<Response | null> {
  if (verifySessionToken(await bearerToken())) return null;
  return json({ ok: false, error: "กรุณาเข้าสู่ระบบใหม่" }, 401);
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
}
