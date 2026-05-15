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
import {
  useAdminBlogPosts,
  useCreateBlogPost,
  useDeleteBlogPost,
  useUpdateBlogPost,
} from "@/hooks/useAdmin";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { BlogPost } from "@/types/api";

interface FormState {
  open: boolean;
  editing: BlogPost | null;
}

export default function BlogAdmin() {
  const { data: posts, isLoading } = useAdminBlogPosts();
  const create = useCreateBlogPost();
  const update = useUpdateBlogPost();
  const del = useDeleteBlogPost();

  const [form, setForm] = useState<FormState>({ open: false, editing: null });

  function openCreate() {
    setForm({ open: true, editing: null });
  }
  function openEdit(post: BlogPost) {
    setForm({ open: true, editing: post });
  }
  function closeForm() {
    setForm({ open: false, editing: null });
  }

  async function handleSubmit(formData: FormData) {
    try {
      if (form.editing) {
        await update.mutateAsync({ id: form.editing.id, formData });
        toast.success("Article updated successfully!");
      } else {
        await create.mutateAsync(formData);
        toast.success("Article published successfully!");
      }
      closeForm();
    } catch (err) {
      toast.error(errorMessage(err, "Could not save article."));
    }
  }

  async function handleDelete(id: number) {
    try {
      await del.mutateAsync(id);
      toast.success("Article deleted.");
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete article."));
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Blog Posts"
        description="Publish dermatology articles and skincare guides."
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New article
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
        ) : !posts || posts.length === 0 ? (
          <EmptyAdminState
            label="No articles yet."
            actionLabel="Write the first article"
            onAction={openCreate}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Author</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts.map((post) => (
                <TableRow key={post.id}>
                  <TableCell className="font-medium">{post.title}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {post.author?.username ? (
                      <Badge variant="outline">@{post.author.username}</Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(post.created_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(post)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <ConfirmDialog
                        destructive
                        title={`Delete "${post.title}"?`}
                        description="This article will be permanently removed from the blog."
                        confirmLabel="Delete"
                        onConfirm={() => handleDelete(post.id)}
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

      <BlogFormDialog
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

// ============================================================
// Form dialog
// ============================================================

interface BlogFormDialogProps {
  open: boolean;
  editing: BlogPost | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => void | Promise<void>;
}

function BlogFormDialog({
  open,
  editing,
  submitting,
  onClose,
  onSubmit,
}: BlogFormDialogProps) {
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    // Drop the file field if no file was selected (legacy behavior — only
    // overwrite featured_image when a new file is provided)
    const file = fd.get("featured_image");
    if (file instanceof File && file.size === 0) {
      fd.delete("featured_image");
    }
    onSubmit(fd);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? onClose() : null)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit article" : "Create article"}
          </DialogTitle>
          <DialogDescription>
            Title and content are required. Image is optional. Content accepts
            HTML (matches the legacy admin behavior).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              name="title"
              required
              defaultValue={editing?.title ?? ""}
              maxLength={200}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="content">Content (HTML allowed)</Label>
            <Textarea
              id="content"
              name="content"
              required
              rows={10}
              defaultValue={editing?.content ?? ""}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="featured_image">Featured image</Label>
            <Input
              id="featured_image"
              name="featured_image"
              type="file"
              accept="image/jpeg,image/png"
            />
            {editing?.featured_image && (
              <p className="text-xs text-muted-foreground">
                Current: <code>{editing.featured_image}</code>. Upload a new file to replace.
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : editing ? "Save changes" : "Publish"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// Shared empty state
// ============================================================

export function EmptyAdminState({
  label,
  actionLabel,
  onAction,
}: {
  label: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 p-12 text-center">
      <p className="text-sm text-muted-foreground">{label}</p>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
