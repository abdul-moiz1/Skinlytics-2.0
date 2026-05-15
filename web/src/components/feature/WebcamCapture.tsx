import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface WebcamCaptureProps {
  onCapture: (file: File, dataUrl: string) => void;
  onClose: () => void;
}

/**
 * Opens the user's camera (rear preferred for skin scans on mobile, falls
 * back to front), shows the live feed, and on Capture turns the current
 * frame into a JPEG File. Releases the media stream on unmount.
 *
 * Designed to render INSIDE a Dialog (no bordered card, no scroll-pushing).
 */
export function WebcamCapture({ onCapture, onClose }: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function tryStream(constraints: MediaStreamConstraints): Promise<MediaStream> {
      return navigator.mediaDevices.getUserMedia(constraints);
    }

    async function start() {
      // Prefer the rear camera (skin scans of arms/legs/etc); fall back
      // to whatever's available on devices with no rear camera (laptops).
      let stream: MediaStream | null = null;
      try {
        stream = await tryStream({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 1280 },
          },
          audio: false,
        });
      } catch {
        try {
          stream = await tryStream({ video: true, audio: false });
        } catch (err) {
          toast.error("Unable to access camera. Please check your permissions.");
          console.error("Camera error:", err);
          onClose();
          return;
        }
      }

      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {
          /* autoplay blocked; user click on capture will still work */
        });
      }
      setIsReady(true);
    }

    start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [onClose]);

  function handleCapture() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `webcam_${Date.now()}.jpg`, { type: "image/jpeg" });
        onCapture(file, dataUrl);
      },
      "image/jpeg",
      0.92,
    );
  }

  return (
    <div>
      <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-2xl bg-foreground">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full object-cover"
        />
        {/* Neutral framing aid — rounded square in the center for any body part */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-[70%] w-[70%] rounded-3xl border-2 border-white/75 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
        </div>
        <p className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-pill bg-white/90 px-3 py-1 text-xs font-semibold text-foreground shadow-sm-soft">
          Center the affected skin area in the frame
        </p>
      </div>

      <canvas ref={canvasRef} className="hidden" />

      <div className="mt-6 flex items-center justify-center gap-3">
        <Button variant="outline" onClick={onClose} size="lg">
          Cancel
        </Button>
        <Button onClick={handleCapture} disabled={!isReady} size="lg">
          <Camera className="h-4 w-4" />
          Capture
        </Button>
      </div>
    </div>
  );
}
