"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { saveProduct } from "@/lib/actions/products";
import { resizeImage } from "@/lib/image-resize";
import { satangToBahtInput } from "@/lib/money";
import type { ProductRow } from "@/lib/queries/catalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type CategoryOption = { id: number; name: string };

export function ProductDialog({
  open,
  product,
  categories,
  onClose,
}: {
  open: boolean;
  product: ProductRow | null;
  categories: CategoryOption[];
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        {open && (
          <ProductForm
            key={product?.id ?? "new"}
            product={product}
            categories={categories}
            onDone={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

function ProductForm({
  product,
  categories,
  onDone,
}: {
  product: ProductRow | null;
  categories: CategoryOption[];
  onDone: () => void;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState<string>(
    product ? String(product.categoryId) : "",
  );
  const [price, setPrice] = useState(product ? satangToBahtInput(product.priceSatang) : "");
  const [cost, setCost] = useState(
    product?.costSatang != null ? satangToBahtInput(product.costSatang) : "",
  );
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(product?.imageUrl ?? null);
  const [removeImage, setRemoveImage] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [processing, setProcessing] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // คืนหน่วยความจำของ object URL ที่สร้างไว้ preview
  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const categoryItems = categories.map((c) => ({ value: String(c.id), label: c.name }));

  async function handleFile(selected: File | undefined) {
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      setErrors((e) => ({ ...e, image: "กรุณาเลือกไฟล์รูปภาพ" }));
      return;
    }
    setProcessing(true);
    try {
      const resized = await resizeImage(selected);
      setFile(resized);
      setPreview(URL.createObjectURL(resized));
      setRemoveImage(false);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.image;
        return next;
      });
    } catch {
      setErrors((e) => ({ ...e, image: "เปิดไฟล์รูปนี้ไม่ได้ ลองไฟล์อื่น" }));
    } finally {
      setProcessing(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function clearImage() {
    setFile(null);
    setPreview(null);
    setRemoveImage(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const fd = new FormData();
    if (product) fd.set("id", String(product.id));
    fd.set("name", name);
    fd.set("categoryId", categoryId);
    fd.set("price", price);
    fd.set("cost", cost);
    fd.set("removeImage", removeImage ? "1" : "0");
    if (file) fd.set("image", file);

    startTransition(async () => {
      const res = await saveProduct(fd);
      if (res.ok) {
        toast.success(product ? "บันทึกการแก้ไขแล้ว" : `เพิ่ม "${name.trim()}" แล้ว`);
        onDone();
      } else {
        setErrors(res.fieldErrors ?? {});
        setFormError(res.fieldErrors ? undefined : res.error);
      }
    });
  }

  const busy = pending || processing;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <DialogHeader>
        <DialogTitle>{product ? "แก้ไขสินค้า" : "เพิ่มสินค้า"}</DialogTitle>
        <DialogDescription>ช่องที่มี * ต้องกรอก ราคากรอกเป็นบาท</DialogDescription>
      </DialogHeader>

      <div className="flex items-center gap-4">
        <div className="relative size-24 shrink-0 overflow-hidden rounded-xl border bg-muted">
          {preview ? (
            <Image src={preview} alt="รูปสินค้า" fill unoptimized className="object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <ImagePlus className="size-8" aria-hidden />
            </div>
          )}
          {processing && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70">
              <Loader2 className="size-6 animate-spin" aria-label="กำลังเตรียมรูป" />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <input
            ref={fileInput}
            id="product-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => handleFile(e.target.files?.[0])}
            aria-describedby="product-image-error"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInput.current?.click()}
            disabled={busy}
          >
            <ImagePlus aria-hidden />
            {preview ? "เปลี่ยนรูป" : "อัปโหลดรูป"}
          </Button>
          {preview && (
            <Button type="button" variant="ghost" onClick={clearImage} disabled={busy}>
              <X aria-hidden />
              เอารูปออก
            </Button>
          )}
        </div>
      </div>
      <FieldError id="product-image-error" message={errors.image} />

      <div className="flex flex-col gap-2">
        <Label htmlFor="product-name">ชื่อสินค้า *</Label>
        <Input
          id="product-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          autoFocus
          aria-invalid={errors.name ? true : undefined}
          aria-describedby="product-name-error"
        />
        <FieldError id="product-name-error" message={errors.name} />
      </div>

      <div className="flex flex-col gap-2">
        <Label id="product-category-label">หมวด *</Label>
        <Select
          value={categoryId === "" ? null : categoryId}
          onValueChange={(v) => setCategoryId((v as string | null) ?? "")}
          items={categoryItems}
        >
          <SelectTrigger
            className="w-full"
            aria-labelledby="product-category-label"
            aria-invalid={errors.categoryId ? true : undefined}
          >
            <SelectValue placeholder="เลือกหมวด" />
          </SelectTrigger>
          <SelectContent>
            {categoryItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError id="product-category-error" message={errors.categoryId} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="product-price">ราคาขาย (บาท) *</Label>
          <Input
            id="product-price"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            aria-invalid={errors.price ? true : undefined}
            aria-describedby="product-price-error"
          />
          <FieldError id="product-price-error" message={errors.price} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="product-cost">ราคาทุน (บาท)</Label>
          <Input
            id="product-cost"
            inputMode="decimal"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            placeholder="ไม่บังคับ"
            aria-invalid={errors.cost ? true : undefined}
            aria-describedby="product-cost-error"
          />
          <FieldError id="product-cost-error" message={errors.cost} />
        </div>
      </div>

      {formError && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {formError}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          ยกเลิก
        </Button>
        <Button type="submit" disabled={busy}>
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          {product ? "บันทึก" : "เพิ่มสินค้า"}
        </Button>
      </DialogFooter>
    </form>
  );
}
