import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { AdminShell } from "@/components/admin/AdminShell";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Blog from "@/pages/Blog";
import BlogPost from "@/pages/BlogPost";
import Scan from "@/pages/Scan";
import ScanResult from "@/pages/ScanResult";
import ScanHistory from "@/pages/ScanHistory";
import Quiz from "@/pages/Quiz";
import QuizResult from "@/pages/QuizResult";
import Recommendations from "@/pages/Recommendations";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import Users from "@/pages/admin/Users";
import BlogAdmin from "@/pages/admin/BlogAdmin";
import QuizAdmin from "@/pages/admin/QuizAdmin";
import ProductsAdmin from "@/pages/admin/ProductsAdmin";
import SkinTypesAdmin from "@/pages/admin/SkinTypesAdmin";
import IngredientsAdmin from "@/pages/admin/IngredientsAdmin";
import NotFound from "@/pages/NotFound";

export const router = createBrowserRouter([
  // ============================================================
  // Public + authenticated user pages — wrapped in AppLayout
  // ============================================================
  {
    element: <AppLayout />,
    children: [
      // Public
      { index: true, element: <Home /> },
      { path: "/login", element: <Login /> },
      { path: "/register", element: <Register /> },
      { path: "/blog", element: <Blog /> },
      { path: "/blog/:postId", element: <BlogPost /> },
      { path: "/recommendations", element: <Recommendations /> },

      // Auth required
      {
        path: "/scan",
        element: (
          <ProtectedRoute>
            <Scan />
          </ProtectedRoute>
        ),
      },
      {
        path: "/scan/result/:analysisId",
        element: (
          <ProtectedRoute>
            <ScanResult />
          </ProtectedRoute>
        ),
      },
      {
        path: "/scan/history",
        element: (
          <ProtectedRoute>
            <ScanHistory />
          </ProtectedRoute>
        ),
      },
      {
        path: "/quiz",
        element: (
          <ProtectedRoute>
            <Quiz />
          </ProtectedRoute>
        ),
      },
      {
        path: "/quiz/result/:resultId",
        element: (
          <ProtectedRoute>
            <QuizResult />
          </ProtectedRoute>
        ),
      },

      // 404 inside the public shell
      { path: "*", element: <NotFound /> },
    ],
  },

  // ============================================================
  // Admin — entirely separate shell, distinct UI
  // ============================================================
  {
    path: "/admin/login",
    element: <AdminLogin />,
  },
  {
    path: "/admin",
    element: (
      <ProtectedRoute requireAdmin loginPath="/admin/login">
        <AdminShell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <AdminDashboard /> },
      // Super-admin only — guard layered on top of the admin guard
      {
        path: "users",
        element: (
          <ProtectedRoute requireSuperAdmin>
            <Users />
          </ProtectedRoute>
        ),
      },
      { path: "blog", element: <BlogAdmin /> },
      { path: "quiz", element: <QuizAdmin /> },
      { path: "products", element: <ProductsAdmin /> },
      { path: "skin-types", element: <SkinTypesAdmin /> },
      { path: "ingredients", element: <IngredientsAdmin /> },
    ],
  },
]);
