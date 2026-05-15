import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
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
  IngredientPayload,
  useAdminIngredients,
  useCreateIngredient,
  useDeleteIngredient,
  useUpdateIngredient,
} from "@/hooks/useAdmin";
import { useSkinTypes } from "@/hooks/useRecommendations";
import { errorMessage } from "@/lib/api";
import type { IngredientRef, SkinTypeRef } from "@/types/api";

interface FormState {
  open: boolean;
  editing: IngredientRef | null;
}

export default function IngredientsAdmin() {
  const { data: ingredients, isLoading } = useAdminIngredients();
  const { data: skinTypes } = useSkinTypes();
  const create = useCreateIngredient();
  const update = useUpdateIngredient();
  const del = useDeleteIngredient();
  const [form, setForm] = useState<FormState>({ open: false, editing: null });

  const skinTypeName = (id: number) =>
    skinTypes?.find((s) => s.id === id)?.name ?? "—";

  function openCreate() {
    setForm({ open: true, editing: null });
  }
  function openEdit(i: IngredientRef) {
    setForm({ open: true, editing: i });
  }
  function closeForm() {
    setForm({ open: false, editing: null });
  }

  async function handleSubmit(payload: IngredientPayload) {
    try {
      if (form.editing) {
        await update.mutateAsync({ id: form.editing.id, payload });
        toast.success("Ingredient updated successfully!");
      } else {
        await create.mutateAsync(payload);
        toast.success("Ingredient added successfully!");
      }
      closeForm();
    } catch (err) {
      toast.error(errorMessage(err, "Could not save ingredient."));
    }
  }

  async function handleDelete(id: number) {
    try {
      await del.mutateAsync(id);
      toast.success("Ingredient deleted.");
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete ingredient."));
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Ingredients"
        description="Active ingredients surfaced in recommendations and scan results."
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New ingredient
          </Button>
        }
      />

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : !ingredients || ingredients.length === 0 ? (
          <EmptyAdminState
            label="No ingredients yet."
            actionLabel="Add the first ingredient"
            onAction={openCreate}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Skin Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ingredients.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="font-medium">{i.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{skinTypeName(i.skin_type_id)}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    <div className="line-clamp-2 max-w-md">{i.description ?? "—"}</div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(i)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <ConfirmDialog
                        destructive
                        title={`Delete "${i.name}"?`}
                        description="This ingredient will be removed from all recommendations."
                        confirmLabel="Delete"
                        onConfirm={() => handleDelete(i.id)}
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
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <IngredientFormDialog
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

interface IngredientFormDialogProps {
  open: boolean;
  editing: IngredientRef | null;
  skinTypes: SkinTypeRef[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: IngredientPayload) => void;
}

function IngredientFormDialog({
  open,
  editing,
  skinTypes,
  submitting,
  onClose,
  onSubmit,
}: IngredientFormDialogProps) {
  const [skinTypeId, setSkinTypeId] = useState<string>(
    editing ? String(editing.skin_type_id) : "",
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    onSubmit({
      name: String(fd.get("name") || "").trim(),
      description: String(fd.get("description") || "").trim() || undefined,
      skin_type_id: Number(skinTypeId),
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? onClose() : null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit ingredient" : "Add ingredient"}
          </DialogTitle>
          <DialogDescription>
            Each ingredient is associated with one skin type and shown on the
            Recommendations page for that type.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              name="name"
              required
              maxLength={100}
              defaultValue={editing?.name ?? ""}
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
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              rows={4}
              defaultValue={editing?.description ?? ""}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !skinTypeId}>
              {submitting ? "Saving…" : "Save ingredient"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
