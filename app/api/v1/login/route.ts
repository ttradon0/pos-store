import { json, readJson } from "@/lib/api/respond";
import { checkPassword } from "@/lib/check-password";
import { createSessionToken } from "@/lib/session-token";

export async function POST(request: Request) {
  const { password } = await readJson(request);
  const result = await checkPassword(password);
  if (!result.ok) return json(result, 401);
  return json({ ok: true, data: { token: createSessionToken() } });
}
