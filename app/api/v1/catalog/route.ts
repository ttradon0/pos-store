import { json, unauthorized } from "@/lib/api/respond";
import { listCategoriesWithCounts, listProducts } from "@/lib/queries/catalog";

export async function GET() {
  const denied = await unauthorized();
  if (denied) return denied;
  const [products, categories] = await Promise.all([listProducts(), listCategoriesWithCounts()]);
  return json({ ok: true, data: { products, categories } });
}
