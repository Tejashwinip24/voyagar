import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { travelOptions } from "@/lib/travel-data";
import { formatMoney, makeBookingRef } from "@/lib/format";
import { useActiveTrip } from "@/hooks/use-active-trip";

export const Route = createFileRoute("/_authenticated/payment")({
  validateSearch: z.object({ option: z.string().max(40).default("") }),
  head: () => ({
    meta: [
      { title: "Checkout — Voyagr" },
      { name: "description", content: "Review your selection and complete a demo checkout." },
      { property: "og:title", content: "Checkout — Voyagr" },
      { property: "og:description", content: "Secure demo checkout for your travel booking." },
    ],
  }),
  component: PaymentPage,
});

const traveller = z.object({
  name: z.string().trim().min(2, "Enter the traveller name").max(80),
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z.string().trim().min(6, "Enter a valid phone number").max(20),
});

function PaymentPage() {
  const { option } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { trip } = useActiveTrip();
  const selected = travelOptions.find((o) => o.id === option) ?? travelOptions[0]!;
  const [method, setMethod] = useState("card");
  const [form, setForm] = useState({ name: "", email: "", phone: "", card: "", expiry: "", cvv: "" });

  const taxes = Math.round(selected.price * 0.12);
  const total = selected.price + taxes;

  const pay = useMutation({
    mutationFn: async () => {
      const parsed = traveller.safeParse(form);
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check your details");
      if (method === "card" && form.card.replace(/\s/g, "").length < 12) {
        throw new Error("Enter a valid card number");
      }
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in first");
      const ref = makeBookingRef();
      await new Promise((r) => setTimeout(r, 1200));
      const { error } = await supabase.from("bookings").insert({
        user_id: auth.user.id,
        trip_id: trip?.id ?? null,
        booking_ref: ref,
        title: selected.title,
        provider: selected.provider,
        type: selected.type,
        price: total,
        status: "confirmed",
        payment_method: method,
        image_url: selected.image,
        traveler_details: parsed.data,
      });
      if (error) throw new Error(error.message);
      return ref;
    },
    onSuccess: (ref) => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      navigate({ to: "/confirmation", search: { ref } });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Checkout</h1>
        <p className="mt-1 text-muted-foreground">
          Demo payment — no real money moves and no card data is stored.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="shadow-card lg:col-span-3">
          <CardHeader>
            <CardTitle>Traveller & payment</CardTitle>
            <CardDescription>We'll email the ticket to this address.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  maxLength={80}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  maxLength={255}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  maxLength={20}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>

            <Separator />

            <RadioGroup value={method} onValueChange={setMethod} className="grid gap-3 sm:grid-cols-3">
              {[
                { id: "card", label: "Card" },
                { id: "upi", label: "UPI" },
                { id: "netbanking", label: "Net banking" },
              ].map((m) => (
                <Label
                  key={m.id}
                  htmlFor={m.id}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-border p-3"
                >
                  <RadioGroupItem id={m.id} value={m.id} />
                  {m.label}
                </Label>
              ))}
            </RadioGroup>

            {method === "card" && (
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2 sm:col-span-3">
                  <Label htmlFor="card">Card number</Label>
                  <Input
                    id="card"
                    inputMode="numeric"
                    maxLength={19}
                    placeholder="4242 4242 4242 4242"
                    value={form.card}
                    onChange={(e) => setForm({ ...form, card: e.target.value })}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="expiry">Expiry</Label>
                  <Input
                    id="expiry"
                    maxLength={5}
                    placeholder="MM/YY"
                    value={form.expiry}
                    onChange={(e) => setForm({ ...form, expiry: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cvv">CVV</Label>
                  <Input
                    id="cvv"
                    maxLength={4}
                    value={form.cvv}
                    onChange={(e) => setForm({ ...form, cvv: e.target.value })}
                  />
                </div>
              </div>
            )}

            {method === "upi" && (
              <div className="space-y-2">
                <Label htmlFor="upi">UPI ID</Label>
                <Input id="upi" placeholder="name@bank" maxLength={60} />
              </div>
            )}

            <Button className="w-full" onClick={() => pay.mutate()} disabled={pay.isPending}>
              {pay.isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Lock className="mr-2 size-4" />}
              Pay {formatMoney(total)}
            </Button>
          </CardContent>
        </Card>

        <Card className="h-fit shadow-card lg:col-span-2">
          <CardHeader>
            <CardTitle>Order summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <img src={selected.image} alt={selected.title} className="h-32 w-full rounded-xl object-cover" />
            <div>
              <p className="font-medium">{selected.title}</p>
              <p className="text-sm text-muted-foreground">{selected.provider}</p>
            </div>
            <Separator />
            <Row label="Base price" value={formatMoney(selected.price)} />
            <Row label="Taxes & fees" value={formatMoney(taxes)} />
            <Separator />
            <Row label="Total" value={formatMoney(total)} strong />
            <Button asChild variant="ghost" size="sm" className="w-full">
              <Link to="/options">Change selection</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between text-sm ${strong ? "text-base font-semibold" : ""}`}>
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span>{value}</span>
    </div>
  );
}