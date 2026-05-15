import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useBlogPost } from "@/hooks/useBlog";
import { formatDate, imageUrl } from "@/lib/utils";

export default function BlogPost() {
  const { postId } = useParams<{ postId: string }>();
  const id = postId ? Number.parseInt(postId, 10) : undefined;
  const { data: post, isLoading, isError } = useBlogPost(id);

  return (
    <div className="bg-warm-white">
      <div className="container max-w-3xl py-section">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1 text-sm font-semibold text-sage hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Blog
        </Link>

        {isLoading && (
          <div className="mt-8 space-y-4">
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="aspect-[16/9] w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}

        {isError && (
          <div className="mt-12 rounded-2xl bg-white p-8 text-center shadow-md-soft">
            <p className="text-muted-foreground">
              This article could not be loaded. It may have been removed.
            </p>
            <Button asChild variant="outline" className="mt-6">
              <Link to="/blog">Back to all articles</Link>
            </Button>
          </div>
        )}

        {!isLoading && !isError && post && (
          <article className="mt-8">
            <header>
              <h1 className="font-serif text-4xl font-bold leading-tight md:text-5xl">
                {post.title}
              </h1>
              <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                <span>By {post.author?.username ?? "Skinlytics"}</span>
                <span>·</span>
                <span>{formatDate(post.created_at)}</span>
              </div>
            </header>

            {post.featured_image && imageUrl(post.featured_image) && (
              <div className="mt-8 overflow-hidden rounded-2xl shadow-lg-soft">
                <img
                  src={imageUrl(post.featured_image)!}
                  alt={post.title}
                  className="aspect-[16/9] w-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).parentElement!.style.display =
                      "none";
                  }}
                />
              </div>
            )}

            <div
              className="prose prose-lg mt-10 max-w-none text-foreground [&_a]:text-sage [&_a]:underline [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-8 [&_h3]:font-serif [&_h3]:text-xl [&_h3]:font-bold [&_h3]:mt-6 [&_p]:leading-relaxed [&_p]:my-4 [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6"
              dangerouslySetInnerHTML={{ __html: post.content }}
            />

            <footer className="mt-12 border-t border-border pt-8">
              <Link
                to="/blog"
                className="inline-flex items-center gap-1 text-sm font-semibold text-sage hover:underline"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to all articles
              </Link>
            </footer>
          </article>
        )}
      </div>
    </div>
  );
}
