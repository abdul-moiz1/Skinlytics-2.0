import { useState } from "react";
import { Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/feature/ConfirmDialog";
import { EmptyAdminState } from "./BlogAdmin";
import {
  useAdminProducts,
  useCreateProduct,
  useDeleteProduct,
  useUpdateProduct,
} from "@/hooks/useAdmin";
import { useSkinTypes } from "@/hooks/useRecommendations";
import { errorMessage } from "@/lib/api";
import { imageUrl } from "@/lib/utils";
import type { ProductRef, SkinTypeRef } from "@/types/api";

interface FormState {
  open: boolean;
  editing: ProductRef | null;
}

export default function ProductsAdmin() {
  const { data: products, isLoading } = useAdminProducts();
  const { data: skinTypes } = useSkinTypes();
  const create = useCreateProduct();
  const update = useUpdateProduct();
  const del = useDeleteProduct();
  const [form, setForm] = useState<FormState>({ open: false, editing: null });

  const skinTypeName = (id: number) =>
    skinTypes?.find((s) => s.id === id)?.name ?? "—";

  function openCreate() {
    setForm({ open: true, editing: null });
  }
  function openEdit(p: ProductRef) {
    setForm({ open: true, editing: p });
  }
  function closeForm() {
    setForm({ open: false, editing: null });
  }

  async function handleSubmit(formData: FormData) {
    try {
      if (form.editing) {
        await update.mutateAsync({ id: form.editing.id, formData });
        toast.success("Product updated successfully!");
      } else {
        await create.mutateAsync(formData);
        toast.success("Product added successfully!");
      }
      closeForm();
    } catch (err) {
      toast.error(errorMessage(err, "Could not save product."));
    }
  }

  async function handleDelete(id: number) {
    try {
      await del.mutateAsync(id);
      toast.success("Product deleted.");
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete product."));
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description="Curated skincare products linked to skin types."
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New product
          </Button>
        }
      />

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : !products || products.length === 0 ? (
          <EmptyAdminState
            label="No products yet."
            actionLabel="Add the first product"
            onAction={openCreate}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Skin Type</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((p) => {
                const url = imageUrl(p.image_filename);
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-md bg-beige text-sage-dark">
                        {url ? (
                          <img
                            src={url}
                            alt={p.name}
                            className="h-full w-full object-cover"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display =
                                "none";
                            }}
                          />
                        ) : (
                          <Sparkles className="h-5 w-5" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{p.name}</div>
                      {p.description && (
                        <div className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted-foreground">
                          {p.description}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {skinTypeName(p.skin_type_id)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(p)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <ConfirmDialog
                          destructive
                          title={`Delete "${p.name}"?`}
                          description="This product will be removed from all recommendations."
                          confirmLabel="Delete"
                          onConfirm={() => handleDelete(p.id)}
                          trigger={
                            <Button size="sm" variant="destructive">
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </Button>
                          }
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      <ProductFormDialog
        key={form.editing?.id ?? "create"}
        open={form.open}
        editing={form.editing}
        skinTypes={skinTypes ?? []}
        submitting={create.isPending || update.isPending}
        onClose={closeForm}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

interface ProductFormDialogProps {
  open: boolean;
  editing: ProductRef | null;
  skinTypes: SkinTypeRef[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => void | Promise<void>;
}

function ProductFormDialog({
  open,
  editing,
  skinTypes,
  submitting,
  onClose,
  onSubmit,
}: ProductFormDialogProps) {
  const [skinTypeId, setSkinTypeId] = useState<string>(
    editing ? String(editing.skin_type_id) : "",
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("image");
    if (file instanceof File && file.size === 0) {
      fd.delete("image");
    }
    fd.set("skin_type_id", skinTypeId);
    onSubmit(fd);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? onClose() : null)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit product" : "Add product"}
          </DialogTitle>
          <DialogDescription>
            Products are surfaced on the Recommendations page filtered by skin type.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              name="name"
              required
              maxLength={150}
              defaultValue={editing?.name ?? ""}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              rows={4}
              defaultValue={editing?.description ?? ""}
            />
          </div>

          <div className="space-y-2">
            <Label>Skin type</Label>
            <Select value={skinTypeId} onValueChange={setSkinTypeId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a skin type" />
              </SelectTrigger>
              <SelectContent>
                {skinTypes.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="image">Image (optional)</Label>
            <Input
              id="image"
              name="image"
              type="file"
              accept="image/jpeg,image/png"
            />
            {editing?.image_filename && (
              <p className="text-xs text-muted-foreground">
                Current: <code>{editing.image_filename}</code>. Upload a new file to replace.
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !skinTypeId}>
              {submitting ? "Saving…" : "Save product"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
