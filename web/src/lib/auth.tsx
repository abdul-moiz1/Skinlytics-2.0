import { createContext, useContext, useEffect, useMemo, ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "./api";
import { clearToken, getToken, setToken } from "./auth-storage";
import type { AuthResponse, User } from "@/types/api";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: { email: string; password: string }) => Promise<AuthResponse>;
  register: (data: { username: string; email: string; password: string }) => Promise<AuthResponse>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: async (): Promise<{ user: User } | null> => {
      // Skip /auth/me probe entirely if we have no token
      if (!getToken()) return null;
      const response = await api.get<{ user: User }>("/auth/me");
      return response.data;
    },
    retry: false,
    staleTime: 1000 * 60 * 5,
  });

  // If the token is gone (cleared by interceptor on 401), evict the cached user
  useEffect(() => {
    if (!getToken() && data?.user) {
      queryClient.setQueryData(["auth", "me"], null);
    }
  }, [data, queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: data?.user ?? null,
      isLoading,
      isAuthenticated: Boolean(data?.user),

      async login(payload) {
        const response = await api.post<AuthResponse>("/auth/login", payload);
        setToken(response.data.access_token);
        queryClient.setQueryData(["auth", "me"], { user: response.data.user });
        return response.data;
      },

      async register(payload) {
        const response = await api.post<AuthResponse>("/auth/register", payload);
        setToken(response.data.access_token);
        queryClient.setQueryData(["auth", "me"], { user: response.data.user });
        return response.data;
      },

      async logout() {
        try {
          await api.post("/auth/logout");
        } catch {
          // Ignore — we're clearing client-side state regardless
        }
        clearToken();
        queryClient.setQueryData(["auth", "me"], null);
        queryClient.clear();
        // Mirror legacy "You have been logged out." flash (info)
        toast.info("You have been logged out.");
      },
    }),
    [data, isLoading, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
