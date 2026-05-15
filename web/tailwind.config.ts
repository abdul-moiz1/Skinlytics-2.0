import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

// Design tokens extracted from Skinlytics/app/static/css/style.css
// Goal: visual parity with the legacy Jinja UI.
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1200px",
      },
    },
    extend: {
      colors: {
        // shadcn semantic tokens (point at brand sage)
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Brand-specific palette (legacy CSS variables)
        sage: {
          DEFAULT: "#6B7B3F",
          light: "#7d8e50",
          dark: "#5a6a34",
        },
        sage2: {
          DEFAULT: "#8B9A6B",
          light: "#9daa82",
        },
        forest: {
          DEFAULT: "#4A6741",
          dark: "#2D3B2D",
          "dark-light": "#3a4d3a",
        },
        cream: "#FFF8F0",
        beige: "#F5F0E8",
        "warm-white": "#FEFCF8",
        // Status colors (legacy)
        "status-success": "#28a745",
        "status-danger": "#dc3545",
        "status-warning": "#ffc107",
        "status-info": "#17a2b8",
        // Scanner accent
        "scan-glow": "#8BFF6B",
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        serif: ["Fraunces", "Georgia", "serif"],
      },
      fontSize: {
        // Legacy scale — closest Tailwind equivalents kept default; these are extras
        "hero": ["3rem", { lineHeight: "1.2", fontWeight: "700" }],
      },
      spacing: {
        // Legacy 8px scale beyond defaults (4/8/16/24/32 are already covered)
        "section": "6rem", // 96px section padding
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        // Brand extras
        pill: "9999px",
      },
      boxShadow: {
        // Legacy named shadows
        "sm-soft": "0 1px 2px rgba(0, 0, 0, 0.05)",
        "md-soft": "0 4px 6px rgba(0, 0, 0, 0.07)",
        "lg-soft": "0 10px 25px rgba(0, 0, 0, 0.1)",
        "xl-soft": "0 20px 40px rgba(0, 0, 0, 0.12)",
        green: "0 4px 14px rgba(107, 123, 63, 0.25)",
        "green-lg": "0 6px 25px rgba(107, 123, 63, 0.35)",
        hover: "0 12px 30px rgba(0, 0, 0, 0.15)",
        nav: "0 1px 8px rgba(0, 0, 0, 0.06)",
        "nav-scrolled": "0 2px 16px rgba(0, 0, 0, 0.1)",
      },
      transitionTimingFunction: {
        bounce: "cubic-bezier(0.68, -0.55, 0.265, 1.55)",
      },
      keyframes: {
        // Scanner line animation (Skinlytics/app/static/css/style.css scanLine keyframe)
        scanLine: {
          "0%, 100%": { top: "0%" },
          "50%": { top: "100%" },
        },
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "scan-line": "scanLine 1.8s ease-in-out infinite",
        "fade-in-up": "fade-in-up 0.4s ease-out",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
