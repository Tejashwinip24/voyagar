import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { favoritesQuery } from "@/lib/queries";
import { recommendedDestinations } from "@/lib/travel-data";
import { formatMoney } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/favorites")({
  head: () => ({
    meta: [
      { title: "Wishlist — Voyagr" },
      { name: "description", content: "Destinations and stays you saved for later." },
      { property: "og:title", content: "Wishlist — Voyagr" },
      { property: "og:description", content: "Your saved destinations and stays." },
    ],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const queryClient = useQueryClient();
  const { data: favorites = [] } = useQuery(favoritesQuery());

  const save = useMutation({
    mutationFn: async (d: { destination: string; country: string; image: string }) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in first");
      const { error } = await supabase.from("favorites").insert({
        user_id: auth.user.id,
        destination: d.destination,
        country: d.country,
        image_url: d.image,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      toast.success("Added to wishlist");
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("favorites").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Wishlist</h1>
        <p className="mt-1 text-muted-foreground">{favorites.length} saved item(s).</p>
      </div>

      {favorites.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.map((f) => (
            <Card key={f.id} className="overflow-hidden pt-0 shadow-card">
              {f.image_url && (
                <img src={f.image_url} alt={f.destination} loading="lazy" className="h-36 w-full object-cover" />
              )}
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">{f.destination}</p>
                  <p className="text-sm text-muted-foreground">{f.country ?? "Saved"}</p>
                </div>
                <Button variant="ghost" size="icon" aria-label="Remove" onClick={() => remove.mutate(f.id)}>
                  <Trash2 className="size-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <section>
        <h2 className="mb-4 text-xl font-semibold tracking-tight">Add from popular destinations</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recommendedDestinations.map((d) => (
            <Card key={d.name} className="overflow-hidden pt-0 shadow-card">
              <img src={d.image} alt={d.name} loading="lazy" className="h-36 w-full object-cover" />
              <CardContent className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <p className="font-semibold">
                    {d.name}, {d.country}
                  </p>
                  <span className="text-sm text-primary">{formatMoney(d.fromPrice)}</span>
                </div>
                <p className="text-sm text-muted-foreground">{d.blurb}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => save.mutate({ destination: d.name, country: d.country, image: d.image })}
                >
                  <Heart className="mr-2 size-4" /> Save
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}