import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuizQuestions, useQuizSubmit } from "@/hooks/useQuiz";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function Quiz() {
  const { data: questions, isLoading } = useQuizQuestions();
  const submitQuiz = useQuizSubmit();
  const navigate = useNavigate();

  const sorted = useMemo(
    () => (questions ?? []).slice().sort((a, b) => a.order - b.order),
    [questions],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, "a" | "b" | "c">>({});

  if (isLoading) {
    return (
      <div className="container max-w-2xl py-section">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="mt-3 h-4 w-1/2" />
        <Skeleton className="mt-8 h-2 w-full" />
        <Skeleton className="mt-10 h-72 w-full" />
      </div>
    );
  }

  if (!sorted || sorted.length === 0) {
    return (
      <div className="container max-w-2xl py-section text-center">
        <h1 className="font-serif text-3xl font-bold">No quiz available</h1>
        <p className="mt-3 text-muted-foreground">
          The quiz hasn't been set up yet. Please check back later.
        </p>
      </div>
    );
  }

  const total = sorted.length;
  const current = sorted[currentIndex];
  const isLast = currentIndex === total - 1;
  const progressPct = ((currentIndex + 1) / total) * 100;
  const currentAnswer = answers[String(current.id)];

  function pick(value: "a" | "b" | "c") {
    setAnswers((prev) => ({ ...prev, [String(current.id)]: value }));
  }

  function goNext() {
    if (!currentAnswer) {
      toast.error("Please select an answer before continuing.");
      return;
    }
    setCurrentIndex((i) => Math.min(total - 1, i + 1));
  }

  function goPrev() {
    setCurrentIndex((i) => Math.max(0, i - 1));
  }

  async function handleSubmit() {
    if (!currentAnswer) {
      toast.error("Please select an answer before continuing.");
      return;
    }
    try {
      const result = await submitQuiz.mutateAsync(answers);
      navigate(`/quiz/result/${result.id}`, { replace: false });
    } catch (err) {
      toast.error(errorMessage(err, "Could not submit quiz."));
    }
  }

  return (
    <div className="bg-warm-white">
      <div className="container max-w-2xl py-section">
        <header>
          <h1 className="font-serif text-4xl font-bold md:text-5xl">
            Skin Health Quiz
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Answer these questions to discover your skin type and get
            personalized recommendations.
          </p>
        </header>

        {/* Progress bar */}
        <div className="mt-8 h-2 w-full overflow-hidden rounded-full bg-beige">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sage to-forest transition-[width] duration-500 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="mt-2 text-right text-sm font-medium text-muted-foreground">
          Question {currentIndex + 1} of {total}
        </div>

        <Card className="mt-6">
          <CardContent className="p-8">
            <h3 className="font-serif text-xl font-bold leading-snug">
              {current.question_text}
            </h3>

            <div className="mt-6 space-y-3">
              {(["a", "b", "c"] as const).map((opt) => {
                const text =
                  opt === "a" ? current.option_a : opt === "b" ? current.option_b : current.option_c;
                const isSelected = currentAnswer === opt;
                return (
                  <label
                    key={opt}
                    className={cn(
                      "flex cursor-pointer items-center gap-4 rounded-xl border-2 px-5 py-4 transition-all",
                      isSelected
                        ? "border-sage bg-sage/5 shadow-sm-soft"
                        : "border-border bg-white hover:border-sage/40 hover:bg-beige",
                    )}
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      checked={isSelected}
                      onChange={() => pick(opt)}
                    />
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                        isSelected ? "border-sage" : "border-border",
                      )}
                    >
                      {isSelected && (
                        <span className="h-2.5 w-2.5 rounded-full bg-sage" />
                      )}
                    </span>
                    <span className="text-base">{text}</span>
                  </label>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={goPrev}
            disabled={currentIndex === 0}
            className={currentIndex === 0 ? "invisible" : ""}
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>

          {!isLast ? (
            <Button type="button" onClick={goNext}>
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={submitQuiz.isPending}
            >
              {submitQuiz.isPending ? "Submitting…" : "Submit"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
