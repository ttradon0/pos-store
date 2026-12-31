import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "ขายสินค้า" };

// หน้าชั่วคราว จะทำจริงในขั้นที่ 6
export default function SellPage() {
  return (
    <div className="p-4 md:p-6">
      <PageHeader title="ขายสินค้า" description="กำลังพัฒนา" />
    </div>
  );
}
