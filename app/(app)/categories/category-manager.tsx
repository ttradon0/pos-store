"use client";

import { useState, useTransition, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createCategory,
  deleteCategory,
  moveCategory,
  renameCategory,
} from "@/lib/actions/categories";
import type { CategoryWithCount } from "@/lib/queries/catalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function CategoryManager({ categories }: { categories: CategoryWithCount[] }) {
  const [newName, setNewName] = useState("");
  const [addError, setAddError] = useState<string>();
  const [adding, startAdding] = useTransition();
  const [moving, startMoving] = useTransition();
  const [editing, setEditing] = useState<CategoryWithCount | null>(null);
  const [deleting, setDeleting] = useState<CategoryWithCount | null>(null);

  function handleAdd(e: FormEvent) {
    e.preventDefault();
    startAdding(async () => {
      const res = await createCategory({ name: newName });
      if (res.ok) {
        toast.success(`เพิ่มหมวด "${newName.trim()}" แล้ว`);
        setNewName("");
        setAddError(undefined);
      } else {
        setAddError(res.error);
      }
    });
  }

  function handleMove(id: number, direction: "up" | "down") {
    startMoving(async () => {
      const res = await moveCategory({ id, direction });
      if (!res.ok) toast.error(res.error);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleAdd} className="rounded-2xl border bg-card p-4 shadow-xs">
        <Label htmlFor="new-category" className="mb-2">
          เพิ่มหมวดใหม่
        </Label>
        <div className="flex gap-2">
          <Input
            id="new-category"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="เช่น ผักผลไม้"
            maxLength={50}
            aria-invalid={addError ? true : undefined}
            aria-describedby={addError ? "new-category-error" : undefined}
          />
          <Button type="submit" disabled={adding || newName.trim() === ""}>
            {adding ? <Loader2 className="animate-spin" aria-hidden /> : <Plus aria-hidden />}
            เพิ่ม
          </Button>
        </div>
        {addError && (
          <p id="new-category-error" role="alert" className="mt-2 text-sm text-destructive">
            {addError}
          </p>
        )}
      </form>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        {categories.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">ยังไม่มีหมวดสินค้า</p>
        ) : (
          <ul className="divide-y" aria-busy={moving}>
            {categories.map((c, i) => (
              <li key={c.id} className="flex items-center gap-2 p-3 pl-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{c.name}</p>
                  <p className="text-sm text-muted-foreground">{c.productCount} สินค้า</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`เลื่อน ${c.name} ขึ้น`}
                  disabled={i === 0 || moving}
                  onClick={() => handleMove(c.id, "up")}
                >
                  <ArrowUp aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`เลื่อน ${c.name} ลง`}
                  disabled={i === categories.length - 1 || moving}
                  onClick={() => handleMove(c.id, "down")}
                >
                  <ArrowDown aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`แก้ชื่อ ${c.name}`}
                  onClick={() => setEditing(c)}
                >
                  <Pencil aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`ลบ ${c.name}`}
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleting(c)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <RenameDialog category={editing} onClose={() => setEditing(null)} />
      <DeleteDialog category={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}

function RenameDialog({
  category,
  onClose,
}: {
  category: CategoryWithCount | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={category !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {category && <RenameForm key={category.id} category={category} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function RenameForm({ category, onDone }: { category: CategoryWithCount; onDone: () => void }) {
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await renameCategory({ id: category.id, name });
      if (res.ok) {
        toast.success("บันทึกชื่อหมวดแล้ว");
        onDone();
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>แก้ชื่อหมวด</DialogTitle>
      </DialogHeader>
      <div className="flex flex-col gap-2">
        <Label htmlFor="rename-category">ชื่อหมวด</Label>
        <Input
          id="rename-category"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={50}
          autoFocus
          aria-invalid={error ? true : undefined}
        />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          ยกเลิก
        </Button>
        <Button type="submit" disabled={pending || name.trim() === ""}>
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          บันทึก
        </Button>
      </DialogFooter>
    </form>
  );
}

function DeleteDialog({
  category,
  onClose,
}: {
  category: CategoryWithCount | null;
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const blocked = (category?.productCount ?? 0) > 0;

  function handleDelete() {
    if (!category) return;
    startTransition(async () => {
      const res = await deleteCategory({ id: category.id });
      if (res.ok) {
        toast.success(`ลบหมวด "${category.name}" แล้ว`);
        onClose();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <AlertDialog open={category !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {blocked ? "ลบหมวดนี้ไม่ได้" : `ลบหมวด "${category?.name}"?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {blocked
              ? `หมวดนี้ยังมีสินค้า ${category?.productCount} รายการ ให้ย้ายสินค้าไปหมวดอื่นก่อน`
              : "ลบแล้วกู้คืนไม่ได้"}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{blocked ? "ปิด" : "ยกเลิก"}</AlertDialogCancel>
          {!blocked && (
            <Button variant="destructive" onClick={handleDelete} disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden />}
              ลบหมวด
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
