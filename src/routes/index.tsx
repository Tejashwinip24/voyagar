import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarRange,
  CloudSun,
  CreditCard,
  MapPinned,
  Sparkles,
  Wallet,
} from "lucide-react";
import heroImage from "@/assets/hero-travel.jpg";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { recommendedDestinations } from "@/lib/travel-data";
import { formatMoney } from "@/lib/format";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Voyagr — AI Travel Planner, Itineraries & Booking" },
      {
        name: "description",
        content:
          "Tell Voyagr where you want to go. Get AI suggestions, day-wise itineraries, flight and hotel options, bookings and live expense tracking.",
      },
      { property: "og:title", content: "Voyagr — AI Travel Planner, Itineraries & Booking" },
      {
        property: "og:description",
        content: "Plan, book and budget your next trip with an AI travel companion.",
      },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Sparkles, title: "AI suggestions", body: "Places, packing lists and budget splits tailored to your trip." },
  { icon: CalendarRange, title: "Day-wise itinerary", body: "A generated plan you can edit, print or export as PDF." },
  { icon: MapPinned, title: "Maps & weather", body: "See your destination and the forecast before you commit." },
  { icon: CreditCard, title: "Bookings", body: "Compare flights, hotels and cars, then checkout in seconds." },
  { icon: Wallet, title: "Expense tracking", body: "Log spends by category and watch your budget in real time." },
  { icon: CloudSun, title: "Smart alerts", body: "Weather shifts and price drops surfaced on your dashboard." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
          <span className="gradient-hero flex size-9 items-center justify-center rounded-xl text-primary-foreground">
            <Sparkles className="size-4" />
          </span>
          <span className="text-base font-semibold tracking-tight">Voyagr</span>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm">
              <Link to="/auth">Log in</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/auth" search={{ mode: "signup" }}>
                Get started
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <img
          src={heroImage}
          alt="Traveller looking over a coastal city at sunrise"
          className="absolute inset-0 size-full object-cover"
        />
        <div className="gradient-hero absolute inset-0 opacity-85" />
        <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-24 sm:py-32">
          <Badge className="animate-rise bg-primary-foreground/15 text-primary-foreground backdrop-blur">
            Powered by AI
          </Badge>
          <h1 className="animate-rise max-w-3xl text-4xl font-semibold tracking-tight text-primary-foreground sm:text-6xl">
            Plan the whole trip in one place.
          </h1>
          <p className="animate-rise max-w-xl text-lg text-primary-foreground/85">
            Enter your destination, dates and budget. Voyagr builds the itinerary, finds the flights and
            hotels, and keeps every rupee accounted for.
          </p>
          <div className="animate-rise flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <Link to="/auth" search={{ mode: "signup" }}>
                Start planning <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
            >
              <Link to="/auth">I already have an account</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20">
        <h2 className="text-3xl font-semibold tracking-tight">Everything a trip needs</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          From the first idea to the last receipt — no spreadsheets, no ten open tabs.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <Card key={f.title} className="shadow-card">
              <CardContent className="pt-6">
                <span className="gradient-soft mb-4 flex size-10 items-center justify-center rounded-xl text-primary">
                  <f.icon className="size-5" />
                </span>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="gradient-soft border-y border-border/70">
        <div className="mx-auto max-w-7xl px-4 py-20">
          <h2 className="text-3xl font-semibold tracking-tight">Popular right now</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recommendedDestinations.slice(0, 6).map((d) => (
              <Card key={d.name} className="overflow-hidden pt-0 shadow-card">
                <img src={d.image} alt={`${d.name}, ${d.country}`} loading="lazy" className="h-44 w-full object-cover" />
                <CardContent>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-semibold">
                      {d.name}, {d.country}
                    </h3>
                    <span className="text-sm font-medium text-primary">{formatMoney(d.fromPrice)}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{d.blurb}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border/70 py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 text-sm text-muted-foreground sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Voyagr — plan smarter, travel further.</p>
          <div className="flex gap-4">
            <Link to="/faq" className="hover:text-foreground">
              FAQ
            </Link>
            <Link to="/contact" className="hover:text-foreground">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
