import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { UserDropdown } from "./UserDropdown";

const NAV_LINKS = [
  { to: "/", label: "Home", auth: false },
  { to: "/scan", label: "Skin Analysis", auth: true },
  { to: "/quiz", label: "Skin Quiz", auth: true },
  { to: "/recommendations", label: "Recommendations", auth: false },
  { to: "/blog", label: "Blog", auth: false },
];

export function Header() {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setIsScrolled(window.scrollY > 50);
    handler();
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  // Close mobile menu when navigating
  useEffect(() => {
    const handler = () => setIsOpen(false);
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, []);

  const visibleLinks = NAV_LINKS.filter((l) => !l.auth || isAuthenticated);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full bg-white transition-shadow duration-300",
        isScrolled ? "shadow-nav-scrolled" : "shadow-nav",
      )}
    >
      <div className="container flex h-[72px] items-center justify-between gap-4">
        {/* Brand */}
        <Link
          to="/"
          className="transition-opacity hover:opacity-80"
          aria-label="Skinlytics — home"
        >
          <Logo size="md" />
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {visibleLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                cn(
                  "rounded-pill px-4 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-beige text-sage-dark"
                    : "text-foreground hover:bg-beige hover:text-sage-dark",
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Right side: auth buttons or user dropdown */}
        <div className="flex items-center gap-2">
          <div className="hidden lg:block">
            {isAuthenticated ? (
              <UserDropdown />
            ) : (
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Log in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register">Sign up</Link>
                </Button>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            aria-label={isOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-foreground hover:bg-beige lg:hidden"
            onClick={() => setIsOpen((v) => !v)}
          >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {isOpen && (
        <div className="border-t border-border bg-white lg:hidden">
          <nav className="container flex flex-col gap-1 py-4">
            {visibleLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-4 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-beige text-sage-dark"
                      : "text-foreground hover:bg-beige",
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="mt-3 border-t border-border pt-3">
              {isAuthenticated ? (
                <UserDropdown />
              ) : (
                <div className="flex flex-col gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link to="/login" onClick={() => setIsOpen(false)}>
                      Log in
                    </Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link to="/register" onClick={() => setIsOpen(false)}>
                      Sign up
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
