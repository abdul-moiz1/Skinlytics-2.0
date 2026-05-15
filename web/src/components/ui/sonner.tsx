import { Toaster as SonnerToaster } from "sonner";
import { AlertTriangle, CheckCircle2, Info, Leaf, XCircle } from "lucide-react";

/**
 * Branded toast notifications. Sage palette, sit in the bottom-right out of
 * the way of any nav bar, prefixed with a small Skinlytics leaf brand mark.
 */
export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      offset={24}
      gap={12}
      duration={5000}
      closeButton
      icons={{
        success: <CheckCircle2 className="h-4 w-4 text-status-success" />,
        error: <XCircle className="h-4 w-4 text-status-danger" />,
        info: <Info className="h-4 w-4 text-sage" />,
        warning: <AlertTriangle className="h-4 w-4 text-status-warning" />,
        loading: <Leaf className="h-4 w-4 animate-pulse text-sage" />,
      }}
      toastOptions={{
        classNames: {
          // Base toast — white card, sage left border, soft shadow, Inter font
          toast:
            "skinlytics-toast group !rounded-xl !border-l-4 !border-sage !bg-white !text-foreground !shadow-lg-soft !font-sans",
          title: "!font-semibold !text-foreground !text-sm",
          description: "!text-muted-foreground !text-sm !leading-relaxed",
          // Per-type left-border tint
          success: "!border-l-status-success",
          error: "!border-l-status-danger",
          info: "!border-l-sage",
          warning: "!border-l-status-warning",
          icon: "!mr-2",
          closeButton:
            "!bg-white !border-border !text-muted-foreground hover:!text-foreground",
        },
      }}
    />
  );
}
