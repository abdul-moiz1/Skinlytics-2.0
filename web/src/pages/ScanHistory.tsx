import { Link } from "react-router-dom";
import { Camera, Clock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useScanHistory } from "@/hooks/useScan";
import { formatDate, imageUrl } from "@/lib/utils";

export default function ScanHistory() {
  const { data: analyses, isLoading, isError } = useScanHistory();

  return (
    <div className="bg-warm-white">
      <div className="container py-section">
        <header className="mx-auto max-w-2xl text-center">
          <h1 className="font-serif text-4xl font-bold md:text-5xl">
            Analysis History
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Your past skin analysis results
          </p>
        </header>

        <div className="mt-10">
          {isLoading && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="aspect-square w-full" />
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </Card>
              ))}
            </div>
          )}

          {isError && (
            <div className="mx-auto max-w-md rounded-2xl bg-white p-8 text-center shadow-md-soft">
              <p className="text-muted-foreground">
                We couldn't load your history right now. Please try again.
              </p>
            </div>
          )}

          {!isLoading && !isError && (analyses?.length ?? 0) === 0 && (
            <div className="mx-auto flex max-w-md flex-col items-center rounded-3xl bg-white p-12 text-center shadow-md-soft">
              <Clock className="h-16 w-16 text-muted-foreground/40" />
              <h3 className="mt-6 font-serif text-xl font-bold">
                No analysis results yet
              </h3>
              <p className="mt-2 text-muted-foreground">
                Start by uploading an image to analyze your skin.
              </p>
              <Button asChild className="mt-6">
                <Link to="/scan">
                  <Camera className="h-4 w-4" />
                  Start Scan
                </Link>
              </Button>
            </div>
          )}

          {!isLoading && !isError && analyses && analyses.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {analyses.map((a) => {
                const url = imageUrl(a.image_filename);
                return (
                  <Link
                    key={a.id}
                    to={`/scan/result/${a.id}`}
                    className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-md-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-hover"
                  >
                    <div className="aspect-square w-full overflow-hidden bg-beige">
                      {url ? (
                        <img
                          src={url}
                          alt={`Analysis from ${formatDate(a.created_at)}`}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).parentElement!.innerHTML =
                              "<div class='flex h-full items-center justify-center text-muted-foreground'>Image unavailable</div>";
                          }}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                          Image unavailable
                        </div>
                      )}
                    </div>
                    <div className="p-5">
                      <div className="font-serif text-lg font-bold">
                        {a.condition}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="font-medium text-sage">
                          {a.confidence.toFixed(2)}% confidence
                        </span>
                        <span className="text-muted-foreground">
                          {formatDate(a.created_at)}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
