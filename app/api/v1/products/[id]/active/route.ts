import { setProductActive } from "@/lib/actions/products";
import { json, readJson, unauthorized } from "@/lib/api/respond";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await unauthorized();
  if (denied) return denied;
  const { active } = await readJson(request);
  return json(await setProductActive({ id: Number((await params).id), active: active as boolean }));
}
