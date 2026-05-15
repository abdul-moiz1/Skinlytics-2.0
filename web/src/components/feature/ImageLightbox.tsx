import { ReactNode, useState } from "react";
import { Maximize2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface ImageLightboxProps {
  src: string;
  alt?: string;
  /** Tailwind classes applied to the inline thumbnail wrapper. */
  className?: string;
  /** Tailwind classes applied to the inner <img> (use to control aspect ratio etc.). */
  imgClassName?: string;
  /** Optional custom inline trigger (defaults to a clickable image with a hover overlay). */
  children?: ReactNode;
}

/**
 * Click-to-enlarge lightbox. Wraps a thumbnail in a Radix Dialog;
 * clicking opens a full-screen view of the image at object-contain.
 * Esc / click-outside / X close it (Dialog handles those for free).
 */
export function ImageLightbox({
  src,
  alt = "",
  className,
  imgClassName,
  children,
}: ImageLightboxProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children ?? (
          <button
            type="button"
            className={cn(
              "group relative block w-full cursor-zoom-in overflow-hidden rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2",
              className,
            )}
            aria-label="Click to enlarge image"
          >
            <img
              src={src}
              alt={alt}
              className={cn(
                "h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]",
                imgClassName,
              )}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            {/* Hover overlay — only visible on pointer devices */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-end justify-end bg-foreground/0 transition-colors group-hover:bg-foreground/20"
            >
              <span className="m-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-foreground opacity-0 shadow-md-soft backdrop-blur transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-3.5 w-3.5" />
                Zoom
              </span>
            </span>
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-5xl border-0 bg-transparent p-0 shadow-none">
        <img
          src={src}
          alt={alt}
          className="block max-h-[90vh] w-full rounded-2xl object-contain"
        />
      </DialogContent>
    </Dialog>
  );
}
