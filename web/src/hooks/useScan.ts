import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type {
  Analysis,
  QualityMetrics,
  ScanResultResponse,
  ScanUploadResponse,
} from "@/types/api";

export interface ScanValidateResponse {
  ok: boolean;
  quality_metrics: QualityMetrics;
}

/** Cheap pre-flight check: runs the OpenCV guard only, no model inference,
 *  no DB row. Used by the upload-preview UI to show 'looks good' / rejection. */
export function useValidateScan() {
  return useMutation({
    mutationFn: async (file: File): Promise<ScanValidateResponse> => {
      const formData = new FormData();
      formData.append("image", file);
      const response = await api.post<ScanValidateResponse>(
        "/scan/validate",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return response.data;
    },
  });
}

export function useScanUpload() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: File): Promise<ScanUploadResponse> => {
      const formData = new FormData();
      formData.append("image", file);
      const response = await api.post<ScanUploadResponse>("/scan/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scan", "history"] });
    },
  });
}

export function useScanResult(analysisId: number | undefined) {
  return useQuery({
    queryKey: ["scan", "result", analysisId],
    enabled: typeof analysisId === "number" && analysisId > 0,
    queryFn: async (): Promise<ScanResultResponse> => {
      const response = await api.get<ScanResultResponse>(`/scan/result/${analysisId}`);
      return response.data;
    },
  });
}

export function useScanHistory() {
  return useQuery({
    queryKey: ["scan", "history"],
    queryFn: async (): Promise<Analysis[]> => {
      const response = await api.get<{ analyses: Analysis[] }>("/scan/history");
      return response.data.analyses;
    },
  });
}
