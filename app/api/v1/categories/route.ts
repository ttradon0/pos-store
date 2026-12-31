import { createCategory } from "@/lib/actions/categories";
import { json, readJson, unauthorized } from "@/lib/api/respond";

export async function POST(request: Request) {
  const denied = await unauthorized();
  if (denied) return denied;
  const { name } = await readJson(request);
  return json(await createCategory({ name: name as string }));
}
