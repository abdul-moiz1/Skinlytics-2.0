import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useBlogPosts } from "@/hooks/useBlog";
import { formatDate, imageUrl, stripHtml } from "@/lib/utils";

export default function Blog() {
  const { data: posts, isLoading, isError } = useBlogPosts();

  return (
    <div className="bg-warm-white">
      <div className="container py-section">
        <header className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-widest text-sage">
            Blog
          </span>
          <h1 className="mt-2 font-serif text-4xl font-bold md:text-5xl">
            Skincare Blog
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Latest articles by dermatologists and skincare experts
          </p>
        </header>

        <div className="mt-12">
          {isLoading && (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-2xl bg-white shadow-md-soft"
                >
                  <Skeleton className="aspect-[16/10] w-full" />
                  <div className="space-y-3 p-6">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {isError && (
            <div className="mx-auto max-w-md rounded-2xl bg-white p-8 text-center shadow-md-soft">
              <p className="text-sm text-muted-foreground">
                We couldn't load articles right now. Please try again in a moment.
              </p>
            </div>
          )}

          {!isLoading && !isError && (posts?.length ?? 0) === 0 && (
            <div className="mx-auto max-w-md rounded-2xl bg-white p-12 text-center shadow-md-soft">
              <p className="text-muted-foreground">
                No articles yet. Check back soon!
              </p>
            </div>
          )}

          {!isLoading && !isError && posts && posts.length > 0 && (
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => {
                const img = imageUrl(post.featured_image);
                return (
                  <Link
                    key={post.id}
                    to={`/blog/${post.id}`}
                    className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-md-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-hover"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-beige">
                      {img ? (
                        <img
                          src={img}
                          alt={post.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display =
                              "none";
                          }}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center font-serif text-2xl text-sage-dark">
                          Skinlytics
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
                        <span>{post.author?.username ?? "Skinlytics"}</span>
                        <span>·</span>
                        <span>{formatDate(post.created_at)}</span>
                      </div>
                      <h3 className="mt-3 font-serif text-xl font-bold leading-snug text-foreground">
                        {post.title}
                      </h3>
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {stripHtml(post.content, 150)}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-sage group-hover:underline">
                        Read More
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </span>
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
