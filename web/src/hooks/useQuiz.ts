import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { QuizQuestion, QuizResult } from "@/types/api";

export function useQuizQuestions() {
  return useQuery({
    queryKey: ["quiz", "questions"],
    queryFn: async (): Promise<QuizQuestion[]> => {
      const response = await api.get<{ questions: QuizQuestion[] }>("/quiz/questions");
      return response.data.questions;
    },
  });
}

export function useQuizSubmit() {
  return useMutation({
    mutationFn: async (
      answers: Record<string, "a" | "b" | "c">,
    ): Promise<QuizResult> => {
      const response = await api.post<{ result: QuizResult }>("/quiz/submit", { answers });
      return response.data.result;
    },
  });
}

export function useQuizResult(resultId: number | undefined) {
  return useQuery({
    queryKey: ["quiz", "result", resultId],
    enabled: typeof resultId === "number" && resultId > 0,
    queryFn: async (): Promise<QuizResult> => {
      const response = await api.get<{ result: QuizResult }>(`/quiz/result/${resultId}`);
      return response.data.result;
    },
  });
}
