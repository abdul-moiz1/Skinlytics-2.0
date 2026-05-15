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
  QuizQuestionPayload,
  useAdminQuizQuestions,
  useCreateQuizQuestion,
  useDeleteQuizQuestion,
  useUpdateQuizQuestion,
} from "@/hooks/useAdmin";
import { errorMessage } from "@/lib/api";
import type { QuizQuestion } from "@/types/api";

interface FormState {
  open: boolean;
  editing: QuizQuestion | null;
}

export default function QuizAdmin() {
  const { data: questions, isLoading } = useAdminQuizQuestions();
  const create = useCreateQuizQuestion();
  const update = useUpdateQuizQuestion();
  const del = useDeleteQuizQuestion();

  const [form, setForm] = useState<FormState>({ open: false, editing: null });

  function openCreate() {
    setForm({ open: true, editing: null });
  }
  function openEdit(q: QuizQuestion) {
    setForm({ open: true, editing: q });
  }
  function closeForm() {
    setForm({ open: false, editing: null });
  }

  async function handleSubmit(payload: QuizQuestionPayload) {
    try {
      if (form.editing) {
        await update.mutateAsync({ id: form.editing.id, payload });
        toast.success("Question updated successfully!");
      } else {
        await create.mutateAsync(payload);
        toast.success("Question added successfully!");
      }
      closeForm();
    } catch (err) {
      toast.error(errorMessage(err, "Could not save question."));
    }
  }

  async function handleDelete(id: number) {
    try {
      await del.mutateAsync(id);
      toast.success("Question deleted.");
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete question."));
    }
  }

  const sorted = (questions ?? []).slice().sort((a, b) => a.order - b.order);

  return (
    <div>
      <AdminPageHeader
        title="Quiz Questions"
        description="Order, edit, and add the questions used to determine a user's skin type."
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New question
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
        ) : sorted.length === 0 ? (
          <EmptyAdminState
            label="No questions yet."
            actionLabel="Add the first question"
            onAction={openCreate}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Question</TableHead>
                <TableHead>Correct</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((q) => (
                <TableRow key={q.id}>
                  <TableCell className="font-medium">{q.order}</TableCell>
                  <TableCell className="max-w-md">
                    <div className="truncate font-medium">{q.question_text}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      a: {q.option_a} · b: {q.option_b} · c: {q.option_c}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="uppercase">
                      {q.correct_answer}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(q)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <ConfirmDialog
                        destructive
                        title={`Delete question #${q.order}?`}
                        description="This question will no longer appear in the quiz."
                        confirmLabel="Delete"
                        onConfirm={() => handleDelete(q.id)}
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

      <QuizFormDialog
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

interface QuizFormDialogProps {
  open: boolean;
  editing: QuizQuestion | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: QuizQuestionPayload) => void;
}

function QuizFormDialog({
  open,
  editing,
  submitting,
  onClose,
  onSubmit,
}: QuizFormDialogProps) {
  const [correctAnswer, setCorrectAnswer] = useState<"a" | "b" | "c">(
    (editing?.correct_answer as "a" | "b" | "c") || "a",
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload: QuizQuestionPayload = {
      question_text: String(fd.get("question_text") || "").trim(),
      option_a: String(fd.get("option_a") || "").trim(),
      option_b: String(fd.get("option_b") || "").trim(),
      option_c: String(fd.get("option_c") || "").trim(),
      correct_answer: correctAnswer,
      order: Number(fd.get("order") || 1),
    };
    onSubmit(payload);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? onClose() : null)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit question" : "Add question"}
          </DialogTitle>
          <DialogDescription>
            Each question has 3 options (a/b/c). Order controls the position
            in the quiz; correct_answer is stored but not used in scoring.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="question_text">Question</Label>
            <Textarea
              id="question_text"
              name="question_text"
              required
              rows={3}
              defaultValue={editing?.question_text ?? ""}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="option_a">Option A</Label>
              <Input
                id="option_a"
                name="option_a"
                required
                maxLength={200}
                defaultValue={editing?.option_a ?? ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="option_b">Option B</Label>
              <Input
                id="option_b"
                name="option_b"
                required
                maxLength={200}
                defaultValue={editing?.option_b ?? ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="option_c">Option C</Label>
              <Input
                id="option_c"
                name="option_c"
                required
                maxLength={200}
                defaultValue={editing?.option_c ?? ""}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Correct answer</Label>
              <Select
                value={correctAnswer}
                onValueChange={(v) => setCorrectAnswer(v as "a" | "b" | "c")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="a">A</SelectItem>
                  <SelectItem value="b">B</SelectItem>
                  <SelectItem value="c">C</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="order">Order</Label>
              <Input
                id="order"
                name="order"
                type="number"
                min={1}
                required
                defaultValue={editing?.order ?? 1}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Save question"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
