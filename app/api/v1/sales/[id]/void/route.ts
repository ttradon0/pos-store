import { voidSale } from "@/lib/actions/sales";
import { json, unauthorized } from "@/lib/api/respond";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await unauthorized();
  if (denied) return denied;
  return json(await voidSale({ id: Number((await params).id) }));
}
