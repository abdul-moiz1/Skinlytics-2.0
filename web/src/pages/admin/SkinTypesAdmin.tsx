import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminShell";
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
  SkinTypePayload,
  useCreateSkinType,
  useDeleteSkinType,
  useUpdateSkinType,
} from "@/hooks/useAdmin";
import { useSkinTypes } from "@/hooks/useRecommendations";
import { errorMessage } from "@/lib/api";
import type { SkinTypeRef } from "@/types/api";

interface FormState {
  open: boolean;
  editing: SkinTypeRef | null;
}

export default function SkinTypesAdmin() {
  const { data: skinTypes, isLoading } = useSkinTypes();
  const create = useCreateSkinType();
  const update = useUpdateSkinType();
  const del = useDeleteSkinType();
  const [form, setForm] = useState<FormState>({ open: false, editing: null });

  function openCreate() {
    setForm({ open: true, editing: null });
  }
  function openEdit(s: SkinTypeRef) {
    setForm({ open: true, editing: s });
  }
  function closeForm() {
    setForm({ open: false, editing: null });
  }

  async function handleSubmit(payload: SkinTypePayload) {
    try {
      if (form.editing) {
        await update.mutateAsync({ id: form.editing.id, payload });
        toast.success("Skin type updated successfully!");
      } else {
        await create.mutateAsync(payload);
        toast.success("Skin type added successfully!");
      }
      closeForm();
    } catch (err) {
      toast.error(errorMessage(err, "Could not save skin type."));
    }
  }

  async function handleDelete(id: number) {
    try {
      await del.mutateAsync(id);
      toast.success("Skin type deleted.");
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete skin type."));
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Skin Types"
        description="The taxonomy that powers product/ingredient recommendations and quiz results."
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New skin type
          </Button>
        }
      />

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : !skinTypes || skinTypes.length === 0 ? (
          <EmptyAdminState
            label="No skin types yet."
            actionLabel="Add the first skin type"
            onAction={openCreate}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {skinTypes.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    <div className="line-clamp-2 max-w-md">{s.description ?? "—"}</div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(s)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <ConfirmDialog
                        destructive
                        title={`Delete "${s.name}"?`}
                        description="This will also remove related products and ingredients linked to this skin type."
                        confirmLabel="Delete"
                        onConfirm={() => handleDelete(s.id)}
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

      <SkinTypeFormDialog
        key={form.editing?.id ?? "create"}
        open={form.open}
        editing={form.editing}
        submitting={create.isPending || update.isPending}
        onClose={closeForm}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

interface SkinTypeFormDialogProps {
  open: boolean;
  editing: SkinTypeRef | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: SkinTypePayload) => void;
}

function SkinTypeFormDialog({
  open,
  editing,
  submitting,
  onClose,
  onSubmit,
}: SkinTypeFormDialogProps) {
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    onSubmit({
      name: String(fd.get("name") || "").trim(),
      description: String(fd.get("description") || "").trim() || undefined,
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? onClose() : null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit skin type" : "Add skin type"}
          </DialogTitle>
          <DialogDescription>
            Names must be unique. The legacy app ships with five defaults
            (Oily, Dry, Combination, Normal, Sensitive).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              name="name"
              required
              maxLength={50}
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

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Save skin type"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
