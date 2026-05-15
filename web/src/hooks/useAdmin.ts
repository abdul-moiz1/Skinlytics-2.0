import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type {
  BlogPost,
  IngredientRef,
  ProductRef,
  QuizQuestion,
  SkinTypeRef,
  User,
} from "@/types/api";

// ============================================================
// Users (super-admin)
// ============================================================

export function useAdminUsers() {
  return useQuery({
    queryKey: ["admin", "users"],
    queryFn: async (): Promise<User[]> => {
      const r = await api.get<{ users: User[] }>("/admin/users");
      return r.data.users;
    },
  });
}

export function useToggleUserAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: number): Promise<{ message: string; user: User }> => {
      const r = await api.post<{ message: string; user: User }>(
        `/admin/users/${userId}/toggle`,
      );
      return r.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

export function useToggleUserBan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: number): Promise<{ message: string; user: User }> => {
      const r = await api.post<{ message: string; user: User }>(
        `/admin/users/${userId}/ban`,
      );
      return r.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });
}

// ============================================================
// Blog (admin)
// ============================================================

export function useAdminBlogPosts() {
  return useQuery({
    queryKey: ["admin", "blog", "posts"],
    queryFn: async (): Promise<BlogPost[]> => {
      // Reuse public listing — same data
      const r = await api.get<{ posts: BlogPost[] }>("/blog/posts");
      return r.data.posts;
    },
  });
}

export function useCreateBlogPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (formData: FormData): Promise<BlogPost> => {
      const r = await api.post<{ post: BlogPost }>("/admin/blog/posts", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return r.data.post;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "blog", "posts"] });
      qc.invalidateQueries({ queryKey: ["blog", "posts"] });
    },
  });
}

export function useUpdateBlogPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: number; formData: FormData }): Promise<BlogPost> => {
      const r = await api.put<{ post: BlogPost }>(
        `/admin/blog/posts/${vars.id}`,
        vars.formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return r.data.post;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "blog", "posts"] });
      qc.invalidateQueries({ queryKey: ["blog", "posts"] });
    },
  });
}

export function useDeleteBlogPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number): Promise<void> => {
      await api.delete(`/admin/blog/posts/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "blog", "posts"] });
      qc.invalidateQueries({ queryKey: ["blog", "posts"] });
    },
  });
}

// ============================================================
// Quiz (admin)
// ============================================================

export interface QuizQuestionPayload {
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  correct_answer: "a" | "b" | "c";
  order: number;
}

export function useAdminQuizQuestions() {
  return useQuery({
    queryKey: ["admin", "quiz", "questions"],
    queryFn: async (): Promise<QuizQuestion[]> => {
      const r = await api.get<{ questions: QuizQuestion[] }>("/admin/quiz/questions");
      return r.data.questions;
    },
  });
}

export function useCreateQuizQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: QuizQuestionPayload): Promise<QuizQuestion> => {
      const r = await api.post<{ question: QuizQuestion }>(
        "/admin/quiz/questions",
        payload,
      );
      return r.data.question;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "quiz", "questions"] });
      qc.invalidateQueries({ queryKey: ["quiz", "questions"] });
    },
  });
}

export function useUpdateQuizQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      id: number;
      payload: Partial<QuizQuestionPayload>;
    }): Promise<QuizQuestion> => {
      const r = await api.put<{ question: QuizQuestion }>(
        `/admin/quiz/questions/${vars.id}`,
        vars.payload,
      );
      return r.data.question;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "quiz", "questions"] });
      qc.invalidateQueries({ queryKey: ["quiz", "questions"] });
    },
  });
}

export function useDeleteQuizQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number): Promise<void> => {
      await api.delete(`/admin/quiz/questions/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "quiz", "questions"] });
      qc.invalidateQueries({ queryKey: ["quiz", "questions"] });
    },
  });
}

// ============================================================
// Products (admin)
// ============================================================

export function useAdminProducts() {
  return useQuery({
    queryKey: ["admin", "products"],
    queryFn: async (): Promise<ProductRef[]> => {
      const r = await api.get<{ products: ProductRef[] }>("/admin/products");
      return r.data.products;
    },
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (formData: FormData): Promise<ProductRef> => {
      const r = await api.post<{ product: ProductRef }>("/admin/products", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return r.data.product;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      qc.invalidateQueries({ queryKey: ["recommendations"] });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: number; formData: FormData }): Promise<ProductRef> => {
      const r = await api.put<{ product: ProductRef }>(
        `/admin/products/${vars.id}`,
        vars.formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return r.data.product;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      qc.invalidateQueries({ queryKey: ["recommendations"] });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number): Promise<void> => {
      await api.delete(`/admin/products/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      qc.invalidateQueries({ queryKey: ["recommendations"] });
    },
  });
}

// ============================================================
// Skin Types (admin)
// ============================================================

export interface SkinTypePayload {
  name: string;
  description?: string;
}

export function useCreateSkinType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SkinTypePayload): Promise<SkinTypeRef> => {
      const r = await api.post<{ skin_type: SkinTypeRef }>("/admin/skin-types", payload);
      return r.data.skin_type;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["skin-types"] });
      qc.invalidateQueries({ queryKey: ["recommendations"] });
    },
  });
}

export function useUpdateSkinType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      id: number;
      payload: Partial<SkinTypePayload>;
    }): Promise<SkinTypeRef> => {
      const r = await api.put<{ skin_type: SkinTypeRef }>(
        `/admin/skin-types/${vars.id}`,
        vars.payload,
      );
      return r.data.skin_type;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["skin-types"] });
      qc.invalidateQueries({ queryKey: ["recommendations"] });
    },
  });
}

export function useDeleteSkinType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number): Promise<void> => {
      await api.delete(`/admin/skin-types/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["skin-types"] });
      qc.invalidateQueries({ queryKey: ["recommendations"] });
    },
  });
}

// ============================================================
// Ingredients (admin)
// ============================================================

export interface IngredientPayload {
  name: string;
  description?: string;
  skin_type_id: number;
}

export function useAdminIngredients() {
  return useQuery({
    queryKey: ["admin", "ingredients"],
    queryFn: async (): Promise<IngredientRef[]> => {
      const r = await api.get<{ ingredients: IngredientRef[] }>("/admin/ingredients");
      return r.data.ingredients;
    },
  });
}

export function useCreateIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: IngredientPayload): Promise<IngredientRef> => {
      const r = await api.post<{ ingredient: IngredientRef }>(
        "/admin/ingredients",
        payload,
      );
      return r.data.ingredient;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "ingredients"] });
      qc.invalidateQueries({ queryKey: ["recommendations"] });
    },
  });
}

export function useUpdateIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      id: number;
      payload: Partial<IngredientPayload>;
    }): Promise<IngredientRef> => {
      const r = await api.put<{ ingredient: IngredientRef }>(
        `/admin/ingredients/${vars.id}`,
        vars.payload,
      );
      return r.data.ingredient;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "ingredients"] });
      qc.invalidateQueries({ queryKey: ["recommendations"] });
    },
  });
}

export function useDeleteIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number): Promise<void> => {
      await api.delete(`/admin/ingredients/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "ingredients"] });
      qc.invalidateQueries({ queryKey: ["recommendations"] });
    },
  });
}
