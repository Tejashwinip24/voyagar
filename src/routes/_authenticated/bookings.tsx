import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { bookingsQuery } from "@/lib/queries";
import { formatDate, formatMoney } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/bookings")({
  head: () => ({
    meta: [
      { title: "My bookings — Voyagr" },
      { name: "description", content: "All your flight, hotel and activity bookings with references and status." },
      { property: "og:title", content: "My bookings — Voyagr" },
      { property: "og:description", content: "Manage every booking in one list." },
    ],
  }),
  component: BookingsPage,
});

function BookingsPage() {
  const queryClient = useQueryClient();
  const { data: bookings = [], isLoading } = useQuery(bookingsQuery());

  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Booking cancelled");
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) return <Skeleton className="h-64 w-full rounded-2xl" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">My bookings</h1>
        <p className="mt-1 text-muted-foreground">{bookings.length} booking(s) on your account.</p>
      </div>

      {bookings.length === 0 ? (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Nothing booked yet</CardTitle>
            <CardDescription>Pick a flight, hotel or experience to get started.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link to="/options">Browse options</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {bookings.map((b) => (
            <Card key={b.id} className="shadow-card">
              <CardContent className="flex flex-wrap items-center gap-4 pt-6">
                {b.image_url && (
                  <img src={b.image_url} alt={b.title} className="h-20 w-28 rounded-xl object-cover" />
                )}
                <div className="min-w-48 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{b.title}</h3>
                    <Badge variant={b.status === "cancelled" ? "secondary" : "default"} className="capitalize">
                      {b.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {b.provider} · {b.type} · {formatDate(b.created_at)}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">{b.booking_ref}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-lg font-semibold">{formatMoney(Number(b.price))}</span>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/confirmation" search={{ ref: b.booking_ref }}>
                      Ticket
                    </Link>
                  </Button>
                  {b.status !== "cancelled" && (
                    <Button variant="ghost" size="sm" onClick={() => cancel.mutate(b.id)}>
                      Cancel
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}