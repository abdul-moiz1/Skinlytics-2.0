import { Link } from "react-router-dom";
import { ShieldAlert, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useAuth } from "@/lib/auth";

// Hero image — Unsplash skincare-themed shots matching the legacy Jinja look.
const HERO_IMAGE =
  "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=900&q=80";
const ABOUT_IMAGE_LEFT =
  "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?w=400&q=80";
const ABOUT_IMAGE_RIGHT =
  "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=400&q=80";
const MISSION_IMAGE =
  "https://images.unsplash.com/photo-1596755389378-c31d21fd1273?w=300&q=80";
const VISION_IMAGE =
  "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=600&q=80";

interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const FEATURES: Feature[] = [
  {
    icon: <Search className="h-7 w-7" />,
    title: "Understand Your Skin",
    description:
      "Everyone's skin is unique. Analysis helps identify your exact skin type and conditions.",
  },
  {
    icon: <ShieldAlert className="h-7 w-7" />,
    title: "Prevent Problems Early",
    description:
      "Early detection of skin issues like acne, dryness, or pigmentation leads to better outcomes.",
  },
  {
    icon: <Sparkles className="h-7 w-7" />,
    title: "Personalized Care",
    description:
      "Get product and ingredient recommendations tailored specifically to your skin's needs.",
  },
];

interface FaqItem {
  q: string;
  a: string;
}

const FAQ: FaqItem[] = [
  {
    q: "What is Skinlytics?",
    a: "Skinlytics is an AI-powered skincare platform that analyzes your skin condition through uploaded or captured photos and provides personalized product recommendations, ingredient guides, and skincare tips.",
  },
  {
    q: "What makes Skinlytics unique?",
    a: "We combine artificial intelligence with dermatologist-backed knowledge to provide accurate skin analysis and truly personalized recommendations — all for free.",
  },
  {
    q: "How accurate is the skin analysis?",
    a: "Our analysis engine provides preliminary assessments to guide your skincare journey. For medical conditions, we always recommend consulting a professional dermatologist.",
  },
  {
    q: "Is my data safe?",
    a: "Absolutely. We take your privacy seriously. Your photos and personal data are encrypted and never shared with third parties.",
  },
];

export default function Home() {
  const { isAuthenticated } = useAuth();
  const ctaHref = isAuthenticated ? "/scan" : "/register";

  return (
    <>
      {/* ===================== HERO ===================== */}
      <section className="relative overflow-hidden bg-gradient-to-br from-cream via-warm-white to-beige">
        <div className="container grid items-center gap-12 py-section lg:grid-cols-2">
          <div>
            <span className="inline-block rounded-pill bg-white/80 px-4 py-1.5 text-sm font-semibold text-sage-dark shadow-sm-soft backdrop-blur">
              AI-Powered Skincare
            </span>
            <h1 className="mt-6 font-serif text-4xl font-bold leading-[1.1] sm:text-5xl md:text-hero">
              Pure Ingredients for{" "}
              <span className="bg-gradient-to-r from-sage to-forest bg-clip-text text-transparent">
                Radiant Skin
              </span>{" "}
              Everyday
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Discover AI-powered skin analysis and personalized skincare
              recommendations tailored just for you.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link to={ctaHref}>Get Started</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <a href="#about">Learn More</a>
              </Button>
            </div>

            {/* Animated brand accent line (matches legacy hero accent gradient) */}
            <div className="hero-accent-line mt-12 h-px w-full" />
          </div>

          <div className="relative">
            <img
              src={HERO_IMAGE}
              alt="Skincare products and natural ingredients"
              className="aspect-[4/5] w-full rounded-3xl object-cover shadow-lg-soft transition-all duration-500 hover:shadow-hover"
            />
            <div className="absolute -bottom-6 -left-6 -z-10 h-24 w-24 rounded-full bg-sage/15" />
            <div className="absolute -right-4 -top-4 -z-10 h-32 w-32 rounded-full bg-forest/10" />
          </div>
        </div>
      </section>

      {/* ===================== ABOUT ===================== */}
      <section id="about" className="bg-warm-white">
        <div className="container py-section">
          <div className="grid items-center gap-10 lg:grid-cols-3">
            <div className="overflow-hidden rounded-2xl shadow-md-soft lg:order-1">
              <img
                src={ABOUT_IMAGE_LEFT}
                alt="Woman using a jade roller"
                className="aspect-[3/4] w-full object-cover transition-transform duration-500 hover:scale-105"
              />
            </div>
            <div className="lg:order-2">
              <span className="text-sm font-semibold uppercase tracking-widest text-sage">
                Why trust us?
              </span>
              <h2 className="mt-2 font-serif text-3xl font-bold leading-tight md:text-4xl">
                Skincare that's simple, effective, and honest.
              </h2>
              <p className="mt-4 leading-relaxed text-muted-foreground">
                At Skinlytics, we believe skincare should be simple, effective,
                and kind to your skin and the planet. Founded with a passion for
                clean beauty, we offer a curated selection of
                dermatologist-tested, cruelty-free products made from safe,
                skin-loving ingredients.
              </p>
              <Button asChild className="mt-6">
                <Link to="/recommendations">Explore more</Link>
              </Button>
            </div>
            <div className="overflow-hidden rounded-2xl shadow-md-soft lg:order-3">
              <img
                src={ABOUT_IMAGE_RIGHT}
                alt="Skincare bottles and serums"
                className="aspect-[3/4] w-full object-cover transition-transform duration-500 hover:scale-105"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ===================== MISSION & VISION ===================== */}
      <section id="mission-vision" className="bg-cream">
        <div className="container py-section">
          <div className="grid gap-8 md:grid-cols-2">
            <article className="rounded-3xl bg-white p-10 shadow-md-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-hover">
              <h3 className="font-serif text-2xl font-bold">Our Mission</h3>
              <div className="mt-6 overflow-hidden rounded-2xl">
                <img
                  src={MISSION_IMAGE}
                  alt="Woman applying skincare"
                  className="aspect-[5/3] w-full object-cover"
                />
              </div>
              <p className="mt-6 leading-relaxed text-muted-foreground">
                To empower every individual with safe, effective, and affordable
                skincare solutions — helping them feel confident in their own
                skin.
              </p>
            </article>

            <article className="relative overflow-hidden rounded-3xl shadow-md-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-hover">
              <img
                src={VISION_IMAGE}
                alt="Woman with skincare routine"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-forest-dark/85 via-forest/60 to-transparent" />
              <div className="relative z-10 flex h-full flex-col justify-end p-10 text-white">
                <h3 className="font-serif text-2xl font-bold">Our Vision</h3>
                <p className="mt-4 leading-relaxed text-white/90">
                  To become a trusted global skincare brand that redefines
                  beauty through inclusivity, sustainability, and science-backed
                  innovation.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ===================== WHY ANALYZE ===================== */}
      <section id="why-analyze" className="bg-warm-white">
        <div className="container py-section">
          <h2 className="text-center font-serif text-3xl font-bold md:text-4xl">
            Why We Need to Analyze Our Skin?
          </h2>
          <div className="mx-auto mt-12 grid gap-6 md:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border-l-4 border-sage bg-white p-8 shadow-sm-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-md-soft"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sage/10 text-sage">
                  {feature.icon}
                </div>
                <h3 className="mt-5 font-serif text-xl font-bold">
                  {feature.title}
                </h3>
                <p className="mt-3 leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== FAQ ===================== */}
      <section id="faq" className="bg-cream">
        <div className="container py-section">
          <div className="mx-auto max-w-3xl text-center">
            <span className="text-sm font-semibold uppercase tracking-widest text-sage">
              FAQ
            </span>
            <h2 className="mt-2 font-serif text-3xl font-bold md:text-4xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Stay glowing with expert skincare advice, daily routines,
              ingredient breakdowns, and insider tricks — everything you need
              for healthy, radiant skin.
            </p>
          </div>

          <div className="mx-auto mt-10 max-w-3xl rounded-2xl bg-white px-8 py-2 shadow-md-soft">
            <Accordion type="single" collapsible defaultValue="0">
              {FAQ.map((item, idx) => (
                <AccordionItem key={item.q} value={String(idx)}>
                  <AccordionTrigger>{item.q}</AccordionTrigger>
                  <AccordionContent>{item.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* ===================== CTA BANNER ===================== */}
      <section className="bg-gradient-to-r from-forest via-sage to-forest text-white">
        <div className="container py-20 text-center">
          <h2 className="font-serif text-3xl font-bold md:text-4xl">
            Start Your Skin Journey Today
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-white/85">
            Join thousands who trust Skinlytics for their daily skincare
            routine.
          </p>
          <Button
            asChild
            size="lg"
            className="mt-8 bg-white text-sage-dark hover:bg-cream hover:text-sage-dark"
          >
            <Link to={ctaHref}>Get Started Free</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
