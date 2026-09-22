import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { CheckCircle2 } from "lucide-react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { bookingsQuery } from "@/lib/queries";
import { formatDate, formatMoney } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/confirmation")({
  validateSearch: z.object({ ref: z.string().max(40).default("") }),
  head: () => ({
    meta: [
      { title: "Booking confirmed — Voyagr" },
      { name: "description", content: "Your booking is confirmed. View the reference, QR ticket and details." },
      { property: "og:title", content: "Booking confirmed — Voyagr" },
      { property: "og:description", content: "Booking reference and e-ticket." },
    ],
  }),
  component: Confirmation,
});

function Confirmation() {
  const { ref } = Route.useSearch();
  const { data: bookings = [], isLoading } = useQuery(bookingsQuery());
  const booking = bookings.find((b) => b.booking_ref === ref) ?? bookings[0];
  const [qr, setQr] = useState("");

  useEffect(() => {
    if (!booking) return;
    QRCode.toDataURL(`VOYAGR:${booking.booking_ref}`, { margin: 1, width: 220 }).then(setQr).catch(() => {});
  }, [booking]);

  if (isLoading) return <Skeleton className="h-72 w-full rounded-2xl" />;
  if (!booking)
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>No booking found</CardTitle>
          <CardDescription>Book an option to see your confirmation here.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link to="/options">Browse options</Link>
          </Button>
        </CardContent>
      </Card>
    );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-14 text-primary" />
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">Booking confirmed</h1>
        <p className="mt-1 text-muted-foreground">
          Reference <span className="font-mono font-medium text-foreground">{booking.booking_ref}</span>
        </p>
      </div>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>{booking.title}</CardTitle>
          <CardDescription>
            {booking.provider} · booked {formatDate(booking.created_at)}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-[1fr_auto]">
          <div className="space-y-2 text-sm">
            <Row label="Type" value={booking.type} />
            <Row label="Status" value={booking.status} />
            <Row label="Paid with" value={booking.payment_method ?? "—"} />
            <Row label="Amount" value={formatMoney(Number(booking.price))} />
          </div>
          {qr && <img src={qr} alt="Booking QR code" className="size-40 self-center rounded-xl bg-white p-2" />}
        </CardContent>
      </Card>

      <div className="no-print flex flex-wrap justify-center gap-3">
        <Button onClick={() => window.print()}>Print ticket</Button>
        <Button asChild variant="outline">
          <Link to="/bookings">All bookings</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium capitalize">{value}</span>
    </div>
  );
}