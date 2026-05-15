import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, RefreshCw, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ImageLightbox } from "@/components/feature/ImageLightbox";
import { useScanResult } from "@/hooks/useScan";
import { formatDate, imageUrl } from "@/lib/utils";
import type { ConfidenceTier } from "@/types/api";

const TIER_BANNERS: Record<ConfidenceTier, { title: string; body: string; tone: string }> = {
  abstain: {
    title: "Image accepted but model is uncertain",
    body:
      "The model is not fully confident in this prediction. Try a clearer, well-lit close-up of the affected area, or consult a dermatologist before acting on this result.",
    tone: "border-status-warning bg-status-warning/15 text-foreground",
  },
  confident: {
    title: "Confident prediction",
    body: "The model is reasonably confident in this result. This is a screening aid, not a medical diagnosis.",
    tone: "border-status-success bg-status-success/10 text-status-success",
  },
};

export default function ScanResult() {
  const { analysisId } = useParams<{ analysisId: string }>();
  const id = analysisId ? Number.parseInt(analysisId, 10) : undefined;
  const { data, isLoading, isError } = useScanResult(id);

  // Animate confidence bars from 0 → final after mount
  const [animateBars, setAnimateBars] = useState(false);
  useEffect(() => {
    if (data) {
      const t = window.setTimeout(() => setAnimateBars(true), 100);
      return () => window.clearTimeout(t);
    }
  }, [data]);

  if (isLoading) {
    return (
      <div className="container max-w-5xl py-section">
        <Skeleton className="h-12 w-2/3" />
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="container max-w-2xl py-section text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-status-danger" />
        <h2 className="mt-4 font-serif text-2xl font-bold">Result not available</h2>
        <p className="mt-2 text-muted-foreground">
          We couldn't load this analysis. It may have been removed.
        </p>
        <Button asChild className="mt-6">
          <Link to="/scan/history">Back to history</Link>
        </Button>
      </div>
    );
  }

  const {
    analysis,
    all_conditions,
    treatment,
    confidence_tier,
    margin,
    entropy,
    quality_metrics,
    skin_type,
    products,
    ingredients,
  } = data;
  const tier = TIER_BANNERS[confidence_tier];
  const imgUrl = imageUrl(analysis.image_filename);
  const hasModelMetrics = margin != null && entropy != null;
  const hasQualityMetrics = !!quality_metrics;

  return (
    <div className="bg-warm-white">
      <div className="container max-w-5xl py-section">
        <header>
          <h1 className="font-serif text-4xl font-bold md:text-5xl">
            Your Skin Analysis Results
          </h1>
          <p className="mt-2 text-muted-foreground">
            Analyzed on {formatDate(analysis.created_at)}
          </p>
        </header>

        {/* Main grid — image + diagnosis */}
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          <Card className="overflow-hidden">
            {imgUrl ? (
              <ImageLightbox
                src={imgUrl}
                alt="Your skin analysis photo"
                className="aspect-square rounded-none"
                imgClassName="aspect-square"
              />
            ) : (
              <div className="flex aspect-square items-center justify-center bg-beige text-muted-foreground">
                Image unavailable
              </div>
            )}
          </Card>

          <Card>
            <CardContent className="p-8">
              <span className="text-xs font-semibold uppercase tracking-widest text-sage">
                Detected Condition
              </span>
              <h2 className="mt-2 font-serif text-3xl font-bold leading-tight">
                {treatment.display_name || analysis.condition}
              </h2>

              {/* Confidence bar */}
              <div className="mt-6">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">Confidence Score</span>
                  <span className="font-bold text-sage">
                    {analysis.confidence.toFixed(2)}%
                  </span>
                </div>
                <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-beige">
                  <div
                    className="confidence-fill h-full rounded-full bg-gradient-to-r from-sage to-forest"
                    style={{
                      width: animateBars ? `${analysis.confidence}%` : "0%",
                    }}
                  />
                </div>
              </div>

              {/* Tier banner */}
              <div className={`mt-6 rounded-xl border-l-4 px-4 py-3 ${tier.tone}`}>
                <p className="text-sm font-semibold">{tier.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-foreground/80">
                  {tier.body}
                </p>
              </div>

              {/* Model metrics — margin/entropy from the abstention check */}
              {hasModelMetrics && (
                <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-beige/40 px-4 py-3 text-xs">
                  <div>
                    <dt className="font-semibold text-muted-foreground">
                      Top-1 margin
                    </dt>
                    <dd className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
                      {margin!.toFixed(2)}%
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-muted-foreground">Entropy</dt>
                    <dd className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
                      {entropy!.toFixed(2)}
                    </dd>
                  </div>
                </dl>
              )}

              {/* Image quality metrics from the OpenCV guard */}
              {hasQualityMetrics && (
                <dl className="mt-3 grid grid-cols-3 gap-3 rounded-xl bg-beige/40 px-4 py-3 text-xs">
                  <div>
                    <dt className="font-semibold text-muted-foreground">
                      Skin coverage
                    </dt>
                    <dd className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
                      {(quality_metrics!.skin_ratio * 100).toFixed(1)}%
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-muted-foreground">
                      Sharpness
                    </dt>
                    <dd className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
                      {quality_metrics!.blur_score.toFixed(0)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-muted-foreground">
                      Brightness
                    </dt>
                    <dd className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
                      {quality_metrics!.brightness.toFixed(0)}
                    </dd>
                  </div>
                </dl>
              )}

              {skin_type && (
                <div className="mt-6">
                  <Badge variant="default">
                    Recommended for: {skin_type.name} Skin
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* All conditions (top-K) */}
        {all_conditions.length > 1 && (
          <section className="mt-12">
            <h3 className="font-serif text-2xl font-bold">Top Predictions</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              How the model ranked the most likely conditions for your image.
            </p>
            <Card className="mt-4">
              <CardContent className="space-y-4 p-6">
                {all_conditions.map((c, idx) => (
                  <div key={`${c.name}-${idx}`}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold">{c.name}</span>
                      <span className="text-muted-foreground">
                        {c.confidence.toFixed(2)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-beige">
                      <div
                        className="confidence-fill h-full rounded-full bg-sage/70"
                        style={{
                          width: animateBars ? `${c.confidence}%` : "0%",
                          transitionDelay: `${idx * 80}ms`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>
        )}

        {/* Treatment */}
        <section className="mt-12">
          <h3 className="font-serif text-2xl font-bold">What This Means</h3>
          <Card className="mt-4">
            <CardContent className="p-6">
              <p className="text-base leading-relaxed">{treatment.treatment}</p>
              {treatment.summary?.length > 0 && (
                <ul className="mt-4 space-y-2 text-muted-foreground">
                  {treatment.summary.map((line, idx) => (
                    <li key={idx} className="flex gap-3">
                      <span className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-sage" />
                      <span className="leading-relaxed">{line}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Products */}
        {products.length > 0 && (
          <section className="mt-12">
            <h3 className="font-serif text-2xl font-bold">
              Recommended Products for You
            </h3>
            {skin_type && (
              <p className="mt-1 text-sm text-muted-foreground">
                Tailored for {skin_type.name.toLowerCase()} skin.
              </p>
            )}
            <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => {
                const url = imageUrl(p.image_filename);
                return (
                  <Card key={p.id}>
                    <div className="flex aspect-[4/3] items-center justify-center bg-beige text-3xl text-sage-dark">
                      {url ? (
                        <img
                          src={url}
                          alt={p.name}
                          className="h-full w-full rounded-t-2xl object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <Sparkles className="h-10 w-10" />
                      )}
                    </div>
                    <CardContent className="p-5">
                      <h4 className="font-serif text-lg font-bold">{p.name}</h4>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {p.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        {/* Ingredients */}
        {ingredients.length > 0 && (
          <section className="mt-12">
            <h3 className="font-serif text-2xl font-bold">
              Key Ingredients to Look For
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              These active ingredients are particularly beneficial for your skin condition.
            </p>
            <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {ingredients.map((ing) => (
                <Card key={ing.id}>
                  <CardContent className="p-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sage/10 text-xl">
                      🌿
                    </div>
                    <h4 className="mt-4 font-serif text-lg font-bold">{ing.name}</h4>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {ing.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Actions */}
        <div className="mt-14 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild variant="outline" size="lg">
            <Link to="/scan/history">
              <ArrowLeft className="h-4 w-4" />
              Back to History
            </Link>
          </Button>
          <Button asChild size="lg">
            <Link to="/scan">
              <RefreshCw className="h-4 w-4" />
              Scan Again
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link to="/recommendations">View All Recommendations</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
