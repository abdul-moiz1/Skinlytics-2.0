import { Link } from "react-router-dom";
import { Facebook, Instagram, Youtube } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

export function Footer() {
  return (
    <footer className="mt-section border-t border-border bg-white">
      <div className="container py-12">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <Link
              to="/"
              className="inline-flex transition-opacity hover:opacity-80"
              aria-label="Skinlytics — home"
            >
              <Logo size="md" />
            </Link>
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">
              Your AI-powered guide to healthy skin — analysis, personalized
              routines, and dermatology-informed content.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold">Quick links</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/" className="hover:text-sage">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/scan" className="hover:text-sage">
                  Skin Analysis
                </Link>
              </li>
              <li>
                <Link to="/quiz" className="hover:text-sage">
                  Skin Quiz
                </Link>
              </li>
              <li>
                <Link to="/recommendations" className="hover:text-sage">
                  Recommendations
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:text-sage">
                  Blog
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold">Connect</h4>
            <div className="flex items-center gap-3">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="rounded-full bg-beige p-2 text-foreground transition-colors hover:bg-sage hover:text-white"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="rounded-full bg-beige p-2 text-foreground transition-colors hover:bg-sage hover:text-white"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="rounded-full bg-beige p-2 text-foreground transition-colors hover:bg-sage hover:text-white"
              >
                <Youtube className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 text-xs text-muted-foreground">
          © {new Date().getFullYear()} Skinlytics. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
