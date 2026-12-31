import { deleteCategory, renameCategory } from "@/lib/actions/categories";
import { json, readJson, unauthorized } from "@/lib/api/respond";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const denied = await unauthorized();
  if (denied) return denied;
  const { name } = await readJson(request);
  return json(await renameCategory({ id: Number((await params).id), name: name as string }));
}

export async function DELETE(_request: Request, { params }: Context) {
  const denied = await unauthorized();
  if (denied) return denied;
  return json(await deleteCategory({ id: Number((await params).id) }));
}
