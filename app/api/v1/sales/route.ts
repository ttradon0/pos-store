import { createSale, type CreateSaleInput } from "@/lib/actions/sales";
import { json, readJson, unauthorized } from "@/lib/api/respond";

export async function POST(request: Request) {
  const denied = await unauthorized();
  if (denied) return denied;
  // createSale ตรวจข้อมูลด้วย Zod และดึงราคาจาก DB เอง
  return json(await createSale((await readJson(request)) as CreateSaleInput));
}
