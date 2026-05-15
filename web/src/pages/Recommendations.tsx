import { useState } from "react";
import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useRecommendations, useSkinTypes } from "@/hooks/useRecommendations";
import { cn, imageUrl } from "@/lib/utils";

export default function Recommendations() {
  const { data: skinTypes, isLoading: loadingTypes } = useSkinTypes();
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined);
  const { data: recs, isLoading: loadingRecs } = useRecommendations(selectedId);

  return (
    <div className="bg-warm-white">
      <div className="container py-section" id="top">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="font-serif text-4xl font-bold leading-tight md:text-5xl">
            Get to Know Which Ingredients Suit Your Skin Type
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Select your skin type below to discover personalized ingredient and
            product recommendations.
          </p>
        </header>

        {/* Skin type selector */}
        <Card className="mx-auto mt-10 max-w-3xl">
          <CardContent className="p-8">
            {loadingTypes ? (
              <div className="flex flex-wrap justify-center gap-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-11 w-32 rounded-pill" />
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap justify-center gap-3">
                {(skinTypes ?? []).map((st) => {
                  const isSelected = st.id === selectedId;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedId(st.id)}
                      className={cn(
                        "rounded-pill border-2 px-6 py-2.5 text-sm font-semibold transition-all",
                        isSelected
                          ? "border-sage bg-sage text-white shadow-green"
                          : "border-border bg-white text-foreground hover:border-sage hover:text-sage",
                      )}
                    >
                      {st.name}
                    </button>
                  );
                })}
              </div>
            )}
            {selectedId === undefined && !loadingTypes && (
              <p className="mt-6 text-center text-sm text-muted-foreground">
                Pick one above to see personalized ingredients, products, and tips.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Loading state */}
        {selectedId !== undefined && loadingRecs && (
          <div className="mx-auto mt-12 max-w-5xl space-y-12">
            <Skeleton className="h-8 w-1/3" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-40 w-full" />
              ))}
            </div>
          </div>
        )}

        {/* Results */}
        {selectedId !== undefined && recs && (
          <div className="mx-auto mt-12 max-w-5xl space-y-16">
            {/* Ingredients */}
            <section>
              <h3 className="font-serif text-2xl font-bold">
                Recommended Ingredients for {recs.skin_type.name} Skin
              </h3>
              {recs.ingredients.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  No ingredients have been added for this skin type yet.
                </p>
              ) : (
                <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {recs.ingredients.map((ing) => (
                    <Card key={ing.id}>
                      <CardContent className="p-6">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sage/10 text-xl">
                          🌿
                        </div>
                        <h4 className="mt-4 font-serif text-lg font-bold">
                          {ing.name}
                        </h4>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                          {ing.description}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </section>

            {/* Products */}
            <section>
              <h3 className="font-serif text-2xl font-bold">
                Product Recommendations
              </h3>
              {recs.products.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  No products have been added for this skin type yet.
                </p>
              ) : (
                <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {recs.products.map((p) => {
                    const url = imageUrl(p.image_filename);
                    return (
                      <Card key={p.id} className="overflow-hidden">
                        <div className="flex aspect-[4/3] items-center justify-center bg-beige text-3xl text-sage-dark">
                          {url ? (
                            <img
                              src={url}
                              alt={p.name}
                              className="h-full w-full object-cover"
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
              )}
            </section>

            {/* Tips */}
            {recs.tips.length > 0 && (
              <section>
                <h3 className="font-serif text-2xl font-bold">
                  Skincare Tips for {recs.skin_type.name} Skin
                </h3>
                <Card className="mt-4">
                  <CardContent className="p-8">
                    <ol className="list-decimal space-y-3 pl-6 text-base leading-relaxed marker:font-bold marker:text-sage">
                      {recs.tips.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ol>
                  </CardContent>
                </Card>
              </section>
            )}

            {/* Back to top */}
            <div className="text-center">
              <Button asChild size="lg">
                <a href="#top">Back to Top</a>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
