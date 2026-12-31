import { moveCategory } from "@/lib/actions/categories";
import { json, readJson, unauthorized } from "@/lib/api/respond";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await unauthorized();
  if (denied) return denied;
  const { direction } = await readJson(request);
  return json(
    await moveCategory({ id: Number((await params).id), direction: direction as "up" | "down" }),
  );
}
