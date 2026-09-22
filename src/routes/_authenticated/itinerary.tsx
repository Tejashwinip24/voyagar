import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarRange, Download, Loader2, Printer, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import { supabase } from "@/integrations/supabase/client";
import { generateItinerary } from "@/lib/ai.functions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { itineraryQuery } from "@/lib/queries";
import { useActiveTrip } from "@/hooks/use-active-trip";
import { daysBetween, formatDate, formatMoney } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/itinerary")({
  head: () => ({
    meta: [
      { title: "Itinerary — Voyagr" },
      { name: "description", content: "Your AI-generated day-by-day travel plan with costs and hotels." },
      { property: "og:title", content: "Itinerary — Voyagr" },
      { property: "og:description", content: "Day-by-day plan you can print or export as PDF." },
    ],
  }),
  component: ItineraryPage,
});

function ItineraryPage() {
  const { trip, isLoading } = useActiveTrip();
  const queryClient = useQueryClient();
  const { data: days = [], isLoading: loadingDays } = useQuery(itineraryQuery(trip?.id ?? null));

  const totalDays = trip ? Math.max(1, daysBetween(trip.start_date, trip.end_date) + 1) : 0;

  const generate = useMutation({
    mutationFn: async () => {
      if (!trip) throw new Error("Create a trip first");
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in first");
      const res = await generateItinerary({
        data: {
          days: Math.min(21, totalDays),
          trip: {
            source: trip.source,
            destination: trip.destination,
            startDate: trip.start_date,
            endDate: trip.end_date,
            budget: Number(trip.budget),
            travelers: trip.travelers,
            travelType: trip.travel_type,
            transport: trip.transport,
            hotelPreference: trip.hotel_preference,
          },
        },
      });
      await supabase.from("itinerary_days").delete().eq("trip_id", trip.id);
      const start = new Date(trip.start_date);
      const rows = res.days.map((d) => {
        const date = new Date(start);
        date.setDate(start.getDate() + (d.day - 1));
        return {
          user_id: auth.user!.id,
          trip_id: trip.id,
          day_number: d.day,
          day_date: date.toISOString().slice(0, 10),
          title: d.title,
          morning: d.morning,
          afternoon: d.afternoon,
          evening: d.evening,
          hotel: d.hotel,
          travel_notes: d.travel,
          estimated_cost: d.cost,
        };
      });
      const { error } = await supabase.from("itinerary_days").insert(rows);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["itinerary", trip?.id] });
      toast.success("Itinerary generated");
    },
    onError: (e) => toast.error(e.message),
  });

  const clear = useMutation({
    mutationFn: async () => {
      if (!trip) return;
      const { error } = await supabase.from("itinerary_days").delete().eq("trip_id", trip.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["itinerary", trip?.id] });
      toast.success("Itinerary cleared");
    },
    onError: (e) => toast.error(e.message),
  });

  function exportPdf() {
    if (!trip) return;
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const margin = 44;
    let y = margin;
    doc.setFontSize(18);
    doc.text(`${trip.source} → ${trip.destination}`, margin, y);
    y += 20;
    doc.setFontSize(11);
    doc.text(`${formatDate(trip.start_date)} – ${formatDate(trip.end_date)}`, margin, y);
    y += 26;
    days.forEach((d) => {
      if (y > 760) {
        doc.addPage();
        y = margin;
      }
      doc.setFontSize(13);
      doc.text(`Day ${d.day_number}: ${d.title ?? ""}`, margin, y);
      y += 16;
      doc.setFontSize(10);
      [
        `Morning: ${d.morning ?? "-"}`,
        `Afternoon: ${d.afternoon ?? "-"}`,
        `Evening: ${d.evening ?? "-"}`,
        `Stay: ${d.hotel ?? "-"}`,
        `Estimated: ${formatMoney(Number(d.estimated_cost))}`,
      ].forEach((line) => {
        doc.splitTextToSize(line, 505).forEach((l: string) => {
          doc.text(l, margin, y);
          y += 13;
        });
      });
      y += 10;
    });
    doc.save(`voyagr-${trip.destination.toLowerCase()}-itinerary.pdf`);
  }

  const total = days.reduce((s, d) => s + Number(d.estimated_cost), 0);

  if (isLoading) return <Skeleton className="h-64 w-full rounded-2xl" />;

  if (!trip)
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>No trip selected</CardTitle>
          <CardDescription>Create a trip to generate an itinerary.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link to="/plan">Plan a trip</Link>
          </Button>
        </CardContent>
      </Card>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Itinerary</h1>
          <p className="mt-1 text-muted-foreground">
            {trip.destination} · {formatDate(trip.start_date)} – {formatDate(trip.end_date)} ·{" "}
            {days.length ? `${formatMoney(total)} estimated` : "no plan yet"}
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <Button onClick={() => generate.mutate()} disabled={generate.isPending}>
            {generate.isPending ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 size-4" />
            )}
            {days.length ? "Regenerate" : "Generate with AI"}
          </Button>
          <Button variant="outline" onClick={exportPdf} disabled={!days.length}>
            <Download className="mr-2 size-4" /> PDF
          </Button>
          <Button variant="outline" onClick={() => window.print()} disabled={!days.length}>
            <Printer className="mr-2 size-4" /> Print
          </Button>
          <Button variant="ghost" onClick={() => clear.mutate()} disabled={!days.length}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      {loadingDays || generate.isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
      ) : days.length === 0 ? (
        <Card className="shadow-card">
          <CardContent className="flex flex-col items-start gap-3 pt-6">
            <CalendarRange className="size-6 text-primary" />
            <p className="text-muted-foreground">
              No plan yet. Generate a {totalDays}-day itinerary tailored to your budget and preferences.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {days.map((d) => (
            <Card key={d.id} className="shadow-card">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-lg">
                    Day {d.day_number} · {d.title}
                  </CardTitle>
                  <span className="text-sm font-medium text-primary">
                    {formatMoney(Number(d.estimated_cost))}
                  </span>
                </div>
                <CardDescription>{d.day_date ? formatDate(d.day_date) : null}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-3">
                <Slot label="Morning" text={d.morning} />
                <Slot label="Afternoon" text={d.afternoon} />
                <Slot label="Evening" text={d.evening} />
                {d.hotel && <Slot label="Stay" text={d.hotel} />}
                {d.travel_notes && <Slot label="Getting around" text={d.travel_notes} />}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function Slot({ label, text }: { label: string; text: string | null }) {
  return (
    <div className="rounded-xl bg-muted/60 p-3">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 text-sm">{text || "—"}</p>
    </div>
  );
}