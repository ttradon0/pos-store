import type { Metadata } from "next";
import { Store } from "lucide-react";
import { SHOP_NAME } from "@/lib/config";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default function LoginPage() {
  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-primary">
            <Store className="size-7 text-primary-foreground" aria-hidden />
          </div>
          <div>
            <h1 className="text-xl font-semibold">{SHOP_NAME}</h1>
            <p className="text-sm text-muted-foreground">ใส่รหัสผ่านเพื่อเข้าสู่ระบบ</p>
          </div>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
