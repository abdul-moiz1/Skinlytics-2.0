import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuizResult } from "@/hooks/useQuiz";
import { formatDate } from "@/lib/utils";

export default function QuizResult() {
  const { resultId } = useParams<{ resultId: string }>();
  const id = resultId ? Number.parseInt(resultId, 10) : undefined;
  const { data: result, isLoading, isError } = useQuizResult(id);

  if (isLoading) {
    return (
      <div className="container max-w-2xl py-section">
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="mt-8 h-72 w-full" />
      </div>
    );
  }

  if (isError || !result) {
    return (
      <div className="container max-w-2xl py-section text-center">
        <h2 className="font-serif text-2xl font-bold">Result not available</h2>
        <p className="mt-2 text-muted-foreground">
          We couldn't load this quiz result.
        </p>
        <Button asChild className="mt-6">
          <Link to="/quiz">Take the quiz</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-warm-white">
      <div className="container max-w-2xl py-section">
        <header>
          <h1 className="font-serif text-4xl font-bold md:text-5xl">
            Your Skin Type Results
          </h1>
        </header>

        <Card className="mt-8 overflow-hidden">
          <div className="bg-gradient-to-r from-sage to-forest px-8 py-10 text-center text-white">
            <span className="text-sm font-semibold uppercase tracking-widest text-white/85">
              Your Skin Type
            </span>
            <h2 className="mt-2 font-serif text-5xl font-bold">
              {result.skin_type_result}
            </h2>
          </div>
          <CardContent className="p-8">
            {result.recommendations_text && (
              <p className="text-base leading-relaxed text-foreground">
                {result.recommendations_text}
              </p>
            )}
            <p className="mt-6 text-sm text-muted-foreground">
              Quiz taken on {formatDate(result.created_at)}
            </p>
          </CardContent>
        </Card>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild size="lg">
            <Link to="/recommendations">View Recommendations</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/quiz">Take Quiz Again</Link>
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link to="/scan">Start Skin Analysis</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
