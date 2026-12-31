"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarRange } from "lucide-react";
import { RANGE_OPTIONS, type RangeKey } from "@/lib/date-range";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const pill =
  "flex h-11 items-center rounded-full border px-4 text-[15px] font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export function RangePicker({
  current,
  from,
  to,
}: {
  current: RangeKey;
  from: string;
  to: string;
}) {
  const [showCustom, setShowCustom] = useState(current === "custom");

  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="ช่วงเวลา" className="flex flex-wrap gap-2">
        {RANGE_OPTIONS.map((o) => {
          const active = current === o.key;
          return (
            <Link
              key={o.key}
              href={o.key === "today" ? "/dashboard" : `/dashboard?range=${o.key}`}
              aria-current={active ? "page" : undefined}
              onClick={() => setShowCustom(false)}
              className={cn(
                pill,
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card hover:bg-muted",
              )}
            >
              {o.label}
            </Link>
          );
        })}
        <button
          type="button"
          aria-expanded={showCustom}
          aria-controls="custom-range"
          onClick={() => setShowCustom((v) => !v)}
          className={cn(
            pill,
            "gap-2",
            current === "custom"
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-card hover:bg-muted",
          )}
        >
          <CalendarRange className="size-4" aria-hidden />
          กำหนดเอง
        </button>
      </nav>

      {showCustom && (
        // ใช้ form GET ธรรมดา: ส่งค่าเป็น ?range=custom&from=...&to=...
        <form
          id="custom-range"
          action="/dashboard"
          className="flex flex-wrap items-end gap-3 rounded-2xl border bg-card p-4"
        >
          <input type="hidden" name="range" value="custom" />
          <div className="flex flex-col gap-2">
            <Label htmlFor="range-from">ตั้งแต่วันที่</Label>
            <Input id="range-from" name="from" type="date" defaultValue={from} required className="w-44" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="range-to">ถึงวันที่</Label>
            <Input id="range-to" name="to" type="date" defaultValue={to} required className="w-44" />
          </div>
          <Button type="submit">ดูยอดขาย</Button>
        </form>
      )}
    </div>
  );
}
