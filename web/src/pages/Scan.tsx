import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ScanSearch,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { WebcamCapture } from "@/components/feature/WebcamCapture";
import { FaceScannerOverlay } from "@/components/feature/FaceScannerOverlay";
import { AnalysisLoaderOverlay } from "@/components/feature/AnalysisLoaderOverlay";
import { useScanUpload, useValidateScan } from "@/hooks/useScan";
import type { ScanValidateResponse } from "@/hooks/useScan";
import { errorMessage } from "@/lib/api";
import axios from "axios";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png"]);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const FACE_SCANNER_MS = 3000;
const MIN_LOADER_MS = 5000;

const INSTRUCTIONS = [
  "Center the affected skin area in the frame",
  "Ensure good lighting on the area you want to scan",
  "Hold the camera steady and focus on the lesion",
  "Keep still while capturing or uploading",
  "Remove makeup, lotions, or coverings for accurate results",
];

type ScanStage = "idle" | "webcam" | "preview" | "scanner" | "loading";

interface PendingImage {
  file: File;
  dataUrl: string;
}

/**
 * Validation result for the preview stage. Discriminated so each case
 * renders the right UI without faking metrics:
 *   loading  → spinner, Analyze disabled
 *   ok       → green "Looks good" + real metrics, Analyze enabled
 *   skipped  → neutral "Ready to analyze" (server didn't respond), Analyze enabled
 *   rejected → amber "We can't analyze this photo" + reason, Analyze disabled
 */
type ValidationState =
  | { kind: "loading" }
  | { kind: "ok"; data: ScanValidateResponse }
  | { kind: "skipped" }
  | { kind: "rejected"; reason: string };

export default function Scan() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<ScanStage>("idle");
  const [pending, setPending] = useState<PendingImage | null>(null);
  const [validation, setValidation] = useState<ValidationState>({ kind: "loading" });

  const validate = useValidateScan();
  const upload = useScanUpload();
  const uploadResultId = useRef<number | null>(null);

  function clientValidate(file: File): string | null {
    if (!ALLOWED_TYPES.has(file.type)) {
      return "Invalid file type. Only JPG and PNG images are allowed.";
    }
    if (file.size > MAX_FILE_SIZE) {
      return "File is too large. Maximum size is 5 MB.";
    }
    return null;
  }

  /** Reset preview state and return to the idle picker. */
  function resetToIdle() {
    setStage("idle");
    setPending(null);
    setValidation({ kind: "loading" });
  }

  /** Move into preview stage and run the OpenCV pre-flight check in parallel. */
  function presentForPreview(file: File, dataUrl: string) {
    setPending({ file, dataUrl });
    setValidation({ kind: "loading" });
    setStage("preview");

    validate.mutate(file, {
      onSuccess: (data) => setValidation({ kind: "ok", data }),
      onError: (err) => {
        // Only treat 422 as a real "not a skin photo" rejection from the
        // OpenCV guard. Other errors (404 if the server hasn't restarted to
        // pick up /scan/validate, 500, network glitches) shouldn't block
        // the user — the actual Analyze endpoint runs the same guard.
        if (axios.isAxiosError(err) && err.response?.status === 422) {
          setValidation({
            kind: "rejected",
            reason: errorMessage(err, "This doesn't look like a skin photo."),
          });
        } else {
          // Pre-flight unavailable; user can still click Analyze and the
          // upload endpoint will run the same guard.
          setValidation({ kind: "skipped" });
        }
      },
    });
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const err = clientValidate(file);
    if (err) {
      toast.error(err);
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      presentForPreview(file, String(ev.target?.result ?? ""));
    };
    reader.readAsDataURL(file);
  }

  function handleWebcamCapture(file: File, dataUrl: string) {
    presentForPreview(file, dataUrl);
  }

  /** User clicked "Analyze" on the preview — kick off the full scan flow.
   *
   *  Visual contract: the scanner overlay always plays its full
   *  FACE_SCANNER_MS animation, even if the API rejects in 200ms. After
   *  the scanner finishes, EITHER we transition to the loader (success
   *  pending or in flight) OR we surface the rejection. This avoids the
   *  jarring "scanner pops up and instantly disappears" flash.
   */
  function startAnalysis() {
    if (!pending) return;
    const { file, dataUrl } = pending;
    void dataUrl; // referenced via `pending.dataUrl` in the scanner overlay
    setStage("scanner");

    const startedAt = Date.now();
    let scannerDone = false;
    let mutationDone = false;
    let mutationError: unknown = null;
    let resultId: number | null = null;
    let aborted = false;
    const timers: number[] = [];

    const clearAllTimers = () => {
      while (timers.length) {
        const t = timers.shift();
        if (typeof t === "number") window.clearTimeout(t);
      }
    };

    /** Terminal step: navigate on success, or bounce back to preview on
     *  error. Idempotent (guarded by `aborted`). */
    const finalize = () => {
      if (aborted) return;
      aborted = true;
      clearAllTimers();
      if (mutationError) {
        const msg = errorMessage(
          mutationError,
          "Could not analyze the image.",
        );
        setStage("preview");
        setValidation({ kind: "rejected", reason: msg });
        toast.error(msg);
      } else if (resultId !== null) {
        navigate(`/scan/result/${resultId}`, { replace: false });
      }
    };

    /** Called whenever scanner animation OR mutation completes. */
    const maybeFinish = () => {
      if (aborted || !scannerDone || !mutationDone) return;
      if (mutationError) {
        finalize();
        return;
      }
      // Success path: keep the loader up at least MIN_LOADER_MS total
      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(0, MIN_LOADER_MS - elapsed);
      timers.push(window.setTimeout(finalize, remaining));
    };

    // Scanner timer: at FACE_SCANNER_MS, swap to loader (or finalize the
    // rejection if the mutation already errored during the scan).
    timers.push(
      window.setTimeout(() => {
        if (aborted) return;
        scannerDone = true;
        if (mutationError) {
          finalize();
          return;
        }
        setStage("loading");
        maybeFinish();
      }, FACE_SCANNER_MS),
    );

    upload.mutate(file, {
      onSuccess: (data) => {
        if (aborted) return;
        resultId = data.analysis.id;
        uploadResultId.current = data.analysis.id;
        mutationDone = true;
        maybeFinish();
      },
      onError: (err) => {
        if (aborted) return;
        mutationError = err;
        mutationDone = true;
        // If the scanner has already finished its 3s animation, finalize
        // immediately. Otherwise wait — the scanner-timer handler will
        // call finalize() when the animation completes, so the user sees
        // the full scan effect before the rejection.
        if (scannerDone) finalize();
      },
    });
  }

  const isPicking = stage === "idle" || stage === "preview";
  const showButtons = stage === "idle";

  return (
    <>
      <div className="bg-warm-white">
        <div className="container max-w-3xl py-section">
          <header className="text-center">
            <h1 className="font-serif text-4xl font-bold md:text-5xl">
              AI Skin Analysis
            </h1>
            <p className="mt-3 text-lg text-muted-foreground">
              Let our AI analyze your skin for personalized recommendations
            </p>
          </header>

          {/* ─────────────  Idle / picker view  ───────────── */}
          {stage === "idle" && (
            <>
              <Card className="mt-10">
                <CardContent className="p-8">
                  <h3 className="font-serif text-lg font-bold">Instructions</h3>
                  <ul className="mt-4 space-y-2.5 text-muted-foreground">
                    {INSTRUCTIONS.map((line) => (
                      <li key={line} className="flex gap-3">
                        <span className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-sage" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Button
                  size="lg"
                  onClick={() => setStage("webcam")}
                  disabled={!isPicking}
                >
                  <Camera className="h-4 w-4" />
                  Start Scanning
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={!isPicking}
                >
                  <Upload className="h-4 w-4" />
                  Upload Image
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>
            </>
          )}

          {/* ─────────────  Preview + validation  ───────────── */}
          {stage === "preview" && pending && (
            <Card className="mt-10 overflow-hidden">
              <div className="grid gap-0 md:grid-cols-2">
                <div className="bg-foreground/95">
                  <img
                    src={pending.dataUrl}
                    alt="Uploaded preview"
                    className="aspect-square w-full object-contain"
                  />
                </div>
                <CardContent className="p-8">
                  <h3 className="font-serif text-2xl font-bold">Preview</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Make sure the affected area is centered and clearly visible.
                  </p>

                  <div className="mt-6">
                    {validation.kind === "loading" && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Checking image quality…
                      </div>
                    )}
                    {validation.kind === "ok" && (
                      <div className="flex items-start gap-2 rounded-xl border-l-4 border-status-success bg-status-success/10 px-4 py-3 text-sm text-status-success">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <p className="font-semibold">Looks good</p>
                          <p className="mt-0.5 text-foreground/80">
                            Skin coverage{" "}
                            <span className="tabular-nums font-semibold">
                              {(validation.data.quality_metrics.skin_ratio * 100).toFixed(0)}%
                            </span>{" "}
                            · sharpness{" "}
                            <span className="tabular-nums font-semibold">
                              {validation.data.quality_metrics.blur_score.toFixed(0)}
                            </span>
                            . Ready to analyze.
                          </p>
                        </div>
                      </div>
                    )}
                    {validation.kind === "skipped" && (
                      <div className="rounded-xl border-l-4 border-border bg-beige/40 px-4 py-3 text-sm">
                        <p className="font-semibold text-foreground">
                          Ready to analyze
                        </p>
                        <p className="mt-0.5 text-foreground/70">
                          The Analyze step will validate the photo and produce
                          a result, or surface a clear reason if it can't.
                        </p>
                      </div>
                    )}
                    {validation.kind === "rejected" && (
                      <div className="rounded-xl border-l-4 border-status-warning bg-status-warning/15 px-4 py-3 text-sm">
                        <p className="font-semibold text-foreground">
                          We can't analyze this photo
                        </p>
                        <p className="mt-1 text-foreground/85">
                          {validation.reason}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-8 flex flex-col gap-2.5">
                    <Button
                      size="lg"
                      className="w-full"
                      disabled={
                        validation.kind === "loading" ||
                        validation.kind === "rejected" ||
                        upload.isPending
                      }
                      onClick={startAnalysis}
                    >
                      <ScanSearch className="h-4 w-4" />
                      Analyze
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="w-full"
                      onClick={resetToIdle}
                    >
                      <RefreshCw className="h-4 w-4" />
                      Pick another
                    </Button>
                  </div>
                </CardContent>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* ─────────────  Webcam (modal — no page scroll)  ───────────── */}
      <Dialog
        open={stage === "webcam"}
        onOpenChange={(open) => {
          if (!open) setStage("idle");
        }}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Capture skin photo</DialogTitle>
          </DialogHeader>
          {stage === "webcam" && (
            <WebcamCapture
              onCapture={handleWebcamCapture}
              onClose={() => setStage("idle")}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Full-screen overlays for the actual analysis flow */}
      {stage === "scanner" && pending && (
        <FaceScannerOverlay imageSrc={pending.dataUrl} />
      )}
      {stage === "loading" && <AnalysisLoaderOverlay />}
    </>
  );
}
