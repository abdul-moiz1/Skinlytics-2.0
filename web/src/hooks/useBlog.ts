import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { BlogPost } from "@/types/api";

export function useBlogPosts() {
  return useQuery({
    queryKey: ["blog", "posts"],
    queryFn: async (): Promise<BlogPost[]> => {
      const response = await api.get<{ posts: BlogPost[] }>("/blog/posts");
      return response.data.posts;
    },
  });
}

export function useBlogPost(postId: number | undefined) {
  return useQuery({
    queryKey: ["blog", "posts", postId],
    enabled: typeof postId === "number" && postId > 0,
    queryFn: async (): Promise<BlogPost> => {
      const response = await api.get<{ post: BlogPost }>(`/blog/posts/${postId}`);
      return response.data.post;
    },
  });
}
