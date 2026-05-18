import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  LayoutDashboard,
  BookOpen,
  Droplet,
  HelpCircle,
  Leaf,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  Users as UsersIcon,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Admin shell — visually distinct from the public site:
 *   - Forest-dark sidebar (brand's darkest color) on a neutral content area
 *   - Slim top bar with "Admin" pill + back-to-site link + user menu
 *   - No marketing footer, no public nav links
 *   - Tighter spacing, no Playfair serif headings (utilitarian feel)
 *
 * Admin pages render inside <Outlet />.
 */

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  superAdminOnly?: boolean;
}

const NAV: NavItem[] = [
  { to: "/admin", label: "Workspace", icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: "/admin/users", label: "Users", icon: <UsersIcon className="h-4 w-4" />, superAdminOnly: true },
  { to: "/admin/blog", label: "Blog Posts", icon: <BookOpen className="h-4 w-4" /> },
  { to: "/admin/quiz", label: "Quiz Questions", icon: <HelpCircle className="h-4 w-4" /> },
  { to: "/admin/products", label: "Products", icon: <Package className="h-4 w-4" /> },
  { to: "/admin/skin-types", label: "Skin Types", icon: <Droplet className="h-4 w-4" /> },
  { to: "/admin/ingredients", label: "Ingredients", icon: <Leaf className="h-4 w-4" /> },
];

export function AdminShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const visibleNav = NAV.filter(
    (item) => !item.superAdminOnly || user?.is_super_admin,
  );

  const initial = user?.username.charAt(0).toUpperCase() ?? "A";

  async function handleLogout() {
    await logout();
    navigate("/", { replace: true });
  }

  return (
    <div className="flex min-h-screen bg-[#f3f5ef]">
      {/* ============ Sidebar (desktop) ============ */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-forest-dark text-white lg:flex">
        <SidebarBrand />
        <SidebarNav items={visibleNav} pathname={location.pathname} />
        <SidebarFooter onLogout={handleLogout} />
      </aside>

      {/* ============ Mobile drawer ============ */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-foreground/60 backdrop-blur-sm lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="absolute left-0 top-0 flex h-full w-64 flex-col bg-forest-dark text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 pt-5">
              <SidebarBrandInner />
              <button
                aria-label="Close menu"
                onClick={() => setDrawerOpen(false)}
                className="text-white/70 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-3 pb-4 pt-3">
              <SidebarNav
                items={visibleNav}
                pathname={location.pathname}
                onItemClick={() => setDrawerOpen(false)}
              />
            </div>
            <div className="mt-auto">
              <SidebarFooter onLogout={handleLogout} />
            </div>
          </aside>
        </div>
      )}

      {/* ============ Main content ============ */}
      <div className="flex min-h-screen flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-border bg-white">
          <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground hover:bg-beige lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-forest-dark px-3 py-1 text-xs font-bold uppercase tracking-widest text-white">
                <ShieldCheck className="h-3 w-3" />
                Admin
              </span>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 rounded-pill px-2 py-1 hover:bg-beige focus:outline-none focus:ring-2 focus:ring-ring">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-forest text-white">
                    {initial}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden text-sm font-medium sm:inline">
                  {user?.username}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="flex flex-col gap-0.5">
                  <span className="font-semibold">{user?.username}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {user?.email}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Go to site
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-status-danger"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Content area */}
        <main className="flex-1 px-4 py-8 lg:px-8 lg:py-10">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

function SidebarBrand() {
  return (
    <div className="flex h-16 items-center px-5">
      <SidebarBrandInner />
    </div>
  );
}

function SidebarBrandInner() {
  return (
    <Link to="/admin" aria-label="Skinlytics admin — home">
      <Logo size="md" variant="light" />
    </Link>
  );
}

function SidebarNav({
  items,
  pathname,
  onItemClick,
}: {
  items: NavItem[];
  pathname: string;
  onItemClick?: () => void;
}) {
  return (
    <nav className="flex-1 space-y-1 px-3">
      <div className="px-3 pt-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
        Manage
      </div>
      {items.map((item) => {
        const isActive =
          item.to === "/admin"
            ? pathname === "/admin"
            : pathname === item.to || pathname.startsWith(item.to + "/");
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onItemClick}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-white/10 text-white"
                : "text-white/75 hover:bg-white/5 hover:text-white",
            )}
          >
            <span
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-md",
                isActive ? "bg-sage text-forest-dark" : "bg-white/5",
              )}
            >
              {item.icon}
            </span>
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

function SidebarFooter({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="border-t border-white/10 p-3">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onLogout}
        className="w-full justify-start text-white/75 hover:bg-white/5 hover:text-white"
      >
        <LogOut className="h-4 w-4" />
        Log out
      </Button>
    </div>
  );
}

/**
 * Page heading for admin pages. Sans-serif, denser than public Playfair headings.
 * Optional right-side action (e.g. "New post" button).
 */
export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
