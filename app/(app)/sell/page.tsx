import { logout } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";

// หน้าชั่วคราว จะทำหน้าขายจริงในขั้นที่ 6
export default function SellPage() {
  return (
    <main className="p-8">
      <h1 className="mb-4 text-xl font-semibold">ขายสินค้า</h1>
      <form action={logout}>
        <Button type="submit" variant="outline">ออกจากระบบ</Button>
      </form>
    </main>
  );
}
