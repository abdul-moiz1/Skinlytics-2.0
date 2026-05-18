import { Link } from "react-router-dom";
import {
  BookOpen,
  Droplet,
  HelpCircle,
  Package,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";

const WORK_AREAS = [
  {
    to: "/admin/users",
    title: "Users",
    description: "Review accounts, admin roles, and access status.",
    icon: Users,
    superAdminOnly: true,
  },
  {
    to: "/admin/blog",
    title: "Blog Posts",
    description: "Publish and maintain dermatology articles.",
    icon: BookOpen,
  },
  {
    to: "/admin/quiz",
    title: "Quiz Questions",
    description: "Adjust the skin-type quiz flow and ordering.",
    icon: HelpCircle,
  },
  {
    to: "/admin/products",
    title: "Products",
    description: "Manage skincare product recommendations.",
    icon: Package,
  },
  {
    to: "/admin/skin-types",
    title: "Skin Types",
    description: "Maintain skin-type descriptions used across the app.",
    icon: Droplet,
  },
  {
    to: "/admin/ingredients",
    title: "Ingredients",
    description: "Curate ingredient guidance by skin type.",
    icon: ShieldCheck,
  },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const visibleAreas = WORK_AREAS.filter(
    (area) => !area.superAdminOnly || user?.is_super_admin,
  );

  return (
    <div>
      <AdminPageHeader
        title="Admin Workspace"
        description="A dedicated control room for Skinlytics content, users, and recommendation data."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibleAreas.map((area) => {
          const Icon = area.icon;
          return (
            <Link key={area.to} to={area.to} className="group block">
              <Card className="h-full transition group-hover:border-sage group-hover:shadow-md">
                <CardContent className="p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sage/10 text-sage-dark">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-sans text-base font-bold">
                    {area.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {area.description}
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
