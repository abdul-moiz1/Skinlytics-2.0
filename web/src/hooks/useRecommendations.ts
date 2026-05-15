import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { RecommendationsResponse, SkinTypeRef } from "@/types/api";

export function useSkinTypes() {
  return useQuery({
    queryKey: ["skin-types"],
    queryFn: async (): Promise<SkinTypeRef[]> => {
      const response = await api.get<{ skin_types: SkinTypeRef[] }>("/skin-types");
      return response.data.skin_types;
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useRecommendations(skinTypeId: number | undefined) {
  return useQuery({
    queryKey: ["recommendations", skinTypeId],
    enabled: typeof skinTypeId === "number" && skinTypeId > 0,
    queryFn: async (): Promise<RecommendationsResponse> => {
      const response = await api.get<RecommendationsResponse>(
        `/recommendations/${skinTypeId}`,
      );
      return response.data;
    },
  });
}
