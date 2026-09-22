import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { profileQuery, tripsQuery } from "@/lib/queries";
import { formatDate, formatMoney } from "@/lib/format";
import { useActiveTrip } from "@/hooks/use-active-trip";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Voyagr" },
      { name: "description", content: "Manage your traveller profile and switch between saved trips." },
      { property: "og:title", content: "Profile — Voyagr" },
      { property: "og:description", content: "Your traveller profile and saved trips." },
    ],
  }),
  component: ProfilePage,
});

const schema = z.object({
  full_name: z.string().trim().min(2, "Enter your name").max(80),
  home_city: z.string().trim().max(80),
});

function ProfilePage() {
  const queryClient = useQueryClient();
  const { data: profile } = useQuery(profileQuery());
  const { data: trips = [] } = useQuery(tripsQuery());
  const { trip, select } = useActiveTrip();
  const [form, setForm] = useState({ full_name: "", home_city: "" });

  useEffect(() => {
    if (profile) setForm({ full_name: profile.full_name ?? "", home_city: profile.home_city ?? "" });
  }, [profile]);

  const save = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse(form);
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check the form");
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in first");
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: auth.user.id, ...parsed.data });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile updated");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Traveller details</CardTitle>
          <CardDescription>Used to personalise AI suggestions and bookings.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="full_name">Full name</Label>
            <Input
              id="full_name"
              maxLength={80}
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="home_city">Home city</Label>
            <Input
              id="home_city"
              maxLength={80}
              value={form.home_city}
              onChange={(e) => setForm({ ...form, home_city: e.target.value })}
            />
          </div>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            Save changes
          </Button>
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Your trips</CardTitle>
          <CardDescription>Pick the trip the app should focus on.</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {trips.length === 0 ? (
            <p className="py-3 text-sm text-muted-foreground">No trips saved yet.</p>
          ) : (
            trips.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">
                    {t.source} → {t.destination}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(t.start_date)} – {formatDate(t.end_date)} · {formatMoney(Number(t.budget))}
                  </p>
                </div>
                <Button
                  variant={trip?.id === t.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => select(t.id)}
                >
                  {trip?.id === t.id ? "Active" : "Make active"}
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}