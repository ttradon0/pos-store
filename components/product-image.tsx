import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** รูปสินค้า หรือ placeholder ถ้าไม่มีรูป (ขนาดกำหนดจาก className ของตัวห่อ) */
export function ProductImage({
  src,
  alt,
  className,
  sizes = "96px",
}: {
  src: string | null;
  alt: string;
  className?: string;
  sizes?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-xl bg-muted", className)}>
      {src ? (
        // รูปถูกย่อเป็น ≤800px ตอนอัปโหลดแล้ว จึงไม่ต้องผ่าน image optimizer
        <Image src={src} alt={alt} fill sizes={sizes} unoptimized className="object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <ImageIcon className="size-1/3 min-h-5 min-w-5" aria-hidden />
          <span className="sr-only">ไม่มีรูป</span>
        </div>
      )}
    </div>
  );
}
