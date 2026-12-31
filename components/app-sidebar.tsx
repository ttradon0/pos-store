"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, LogOut, Menu, Package, ShoppingCart, Store, Tags } from "lucide-react";
import { logout } from "@/lib/actions/auth";
import { SHOP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/sell", label: "ขายสินค้า", icon: ShoppingCart },
  { href: "/products", label: "จัดการสินค้า", icon: Package },
  { href: "/categories", label: "จัดการหมวด", icon: Tags },
] as const;

function Brand() {
  return (
    <div className="flex items-center gap-3 px-2">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary">
        <Store className="size-5 text-primary-foreground" aria-hidden />
      </div>
      <span className="truncate text-lg font-semibold">{SHOP_NAME}</span>
    </div>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="เมนูหลัก" className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors",
              "outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              active
                ? "bg-brand-soft font-semibold text-brand-ink"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="size-5 shrink-0" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function LogoutButton() {
  return (
    <form action={logout}>
      <Button
        type="submit"
        variant="ghost"
        className="w-full justify-start gap-3 px-3 text-[15px] text-muted-foreground"
      >
        <LogOut className="size-5" aria-hidden />
        ออกจากระบบ
      </Button>
    </form>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <Brand />
      <NavLinks onNavigate={onNavigate} />
      <div className="mt-auto border-t pt-4">
        <LogoutButton />
      </div>
    </div>
  );
}

/** sidebar ถาวรบนจอใหญ่ (lg ขึ้นไป) */
export function DesktopSidebar() {
  return (
    <aside className="sticky top-0 hidden h-svh w-60 shrink-0 border-r bg-sidebar lg:block">
      <SidebarBody />
    </aside>
  );
}

/** แถบด้านบน + เมนู hamburger บนจอเล็ก */
export function MobileTopBar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-sidebar px-2 lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger render={<Button variant="ghost" size="icon" aria-label="เปิดเมนู" />}>
          <Menu className="size-6" aria-hidden />
        </SheetTrigger>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">เมนู</SheetTitle>
          <SidebarBody onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <span className="truncate font-semibold">{SHOP_NAME}</span>
    </header>
  );
}
