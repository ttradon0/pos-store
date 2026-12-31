import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "จัดการหมวด" };

// หน้าชั่วคราว จะทำจริงในขั้นที่ 5
export default function CategoriesPage() {
  return (
    <div className="p-4 md:p-6">
      <PageHeader title="จัดการหมวด" description="กำลังพัฒนา" />
    </div>
  );
}
