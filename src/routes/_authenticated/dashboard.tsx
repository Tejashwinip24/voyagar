import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarRange, Luggage, Plane, TrendingUp, Wallet } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { bookingsQuery, expensesQuery, profileQuery } from "@/lib/queries";
import { useActiveTrip } from "@/hooks/use-active-trip";
import { daysBetween, formatDate, formatMoney } from "@/lib/format";
import { recommendedDestinations } from "@/lib/travel-data";
import { WeatherCard } from "@/components/weather-card";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Voyagr" },
      { name: "description", content: "Your upcoming trip, budget health, bookings and AI tips at a glance." },
      { property: "og:title", content: "Dashboard — Voyagr" },
      { property: "og:description", content: "Trip overview, budget and bookings in one place." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { trip, isLoading } = useActiveTrip();
  const { data: profile } = useQuery(profileQuery());
  const { data: bookings = [] } = useQuery(bookingsQuery());
  const { data: expenses = [] } = useQuery(expensesQuery(trip?.id ?? null));

  const spent = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const budget = Number(trip?.budget ?? 0);
  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
  const nights = trip ? daysBetween(trip.start_date, trip.end_date) : 0;
  const countdown = trip
    ? Math.max(0, Math.ceil((new Date(trip.start_date).getTime() - Date.now()) / 86400000))
    : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Hello{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""} 👋
          </h1>
          <p className="mt-1 text-muted-foreground">Here's how your travel plans are shaping up.</p>
        </div>
        <Button asChild>
          <Link to="/plan">Plan a new trip</Link>
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : trip ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="gradient-hero border-0 text-primary-foreground shadow-glow lg:col-span-2">
            <CardHeader>
              <Badge className="w-fit bg-primary-foreground/15 text-primary-foreground">
                {countdown === 0 ? "Happening now" : `In ${countdown} days`}
              </Badge>
              <CardTitle className="text-3xl">
                {trip.source} → {trip.destination}
              </CardTitle>
              <CardDescription className="text-primary-foreground/80">
                {formatDate(trip.start_date)} – {formatDate(trip.end_date)} · {nights} nights ·{" "}
                {trip.travelers} traveller{trip.travelers > 1 ? "s" : ""}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button asChild variant="secondary" size="sm">
                <Link to="/itinerary">View itinerary</Link>
              </Button>
              <Button asChild variant="secondary" size="sm">
                <Link to="/options">Browse options</Link>
              </Button>
              <Button asChild variant="secondary" size="sm">
                <Link to="/assistant">Ask the AI</Link>
              </Button>
            </CardContent>
          </Card>
          <WeatherCard destination={trip.destination} />
        </div>
      ) : (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>No trips yet</CardTitle>
            <CardDescription>Create your first trip and Voyagr will do the heavy lifting.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link to="/plan">Plan a trip</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Wallet} label="Budget" value={formatMoney(budget)} hint={`${pct}% used`} />
        <StatCard icon={TrendingUp} label="Spent" value={formatMoney(spent)} hint={`${expenses.length} entries`} />
        <StatCard icon={Plane} label="Bookings" value={String(bookings.length)} hint="confirmed & pending" />
        <StatCard icon={CalendarRange} label="Nights" value={String(nights)} hint="on this trip" />
      </div>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="text-lg">Budget health</CardTitle>
          <CardDescription>
            {formatMoney(spent)} of {formatMoney(budget)} used
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Progress value={pct} />
          <p className="text-sm text-muted-foreground">
            {budget === 0
              ? "Set a budget on your trip to track this."
              : pct > 90
                ? "You're close to your limit — review your expenses."
                : `${formatMoney(Math.max(0, budget - spent))} still available.`}
          </p>
          <Button asChild variant="outline" size="sm">
            <Link to="/expenses">Manage expenses</Link>
          </Button>
        </CardContent>
      </Card>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <Luggage className="size-4 text-primary" />
          <h2 className="text-xl font-semibold tracking-tight">Recommended for you</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recommendedDestinations.slice(0, 3).map((d) => (
            <Card key={d.name} className="overflow-hidden pt-0 shadow-card">
              <img src={d.image} alt={d.name} loading="lazy" className="h-40 w-full object-cover" />
              <CardContent>
                <div className="flex items-baseline justify-between">
                  <h3 className="font-semibold">{d.name}</h3>
                  <span className="text-sm text-primary">{formatMoney(d.fromPrice)}</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{d.blurb}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Wallet;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <Card className="shadow-card">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{label}</span>
          <Icon className="size-4 text-primary" />
        </div>
        <p className="mt-2 text-2xl font-semibold">{value}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}