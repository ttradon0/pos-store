import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Dashboard" };

// หน้าชั่วคราว จะทำจริงในขั้นที่ 7
export default function DashboardPage() {
  return (
    <div className="p-4 md:p-6">
      <PageHeader title="Dashboard" description="กำลังพัฒนา" />
    </div>
  );
}
