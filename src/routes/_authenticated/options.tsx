import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Heart, Star } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { optionTypeLabels, travelOptions, type OptionType } from "@/lib/travel-data";
import { formatMoney } from "@/lib/format";
import { useActiveTrip } from "@/hooks/use-active-trip";

export const Route = createFileRoute("/_authenticated/options")({
  head: () => ({
    meta: [
      { title: "Travel options — Voyagr" },
      { name: "description", content: "Compare flights, hotels, rental cars, attractions and restaurants." },
      { property: "og:title", content: "Travel options — Voyagr" },
      { property: "og:description", content: "Compare and book flights, hotels and experiences." },
    ],
  }),
  component: OptionsPage,
});

const types = Object.keys(optionTypeLabels) as OptionType[];

function OptionsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { trip } = useActiveTrip();
  const [type, setType] = useState<OptionType>("flight");
  const [maxPrice, setMaxPrice] = useState(12000);
  const [sort, setSort] = useState("price");

  const list = useMemo(() => {
    const filtered = travelOptions.filter((o) => o.type === type && o.price <= maxPrice);
    return [...filtered].sort((a, b) =>
      sort === "price" ? a.price - b.price : sort === "rating" ? b.rating - a.rating : a.title.localeCompare(b.title),
    );
  }, [type, maxPrice, sort]);

  const favorite = useMutation({
    mutationFn: async (title: string) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in first");
      const { error } = await supabase.from("favorites").insert({
        user_id: auth.user.id,
        destination: title,
        country: trip?.destination ?? null,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      toast.success("Saved to your wishlist");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Travel options</h1>
        <p className="mt-1 text-muted-foreground">
          {trip ? `Curated for ${trip.source} → ${trip.destination}` : "Create a trip to personalise these."}
        </p>
      </div>

      <Tabs value={type} onValueChange={(v) => setType(v as OptionType)}>
        <TabsList className="flex-wrap">
          {types.map((t) => (
            <TabsTrigger key={t} value={t}>
              {optionTypeLabels[t]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card className="shadow-card">
        <CardContent className="flex flex-wrap items-center gap-6 pt-6">
          <div className="min-w-56 flex-1">
            <p className="mb-2 text-sm font-medium">Max price: {formatMoney(maxPrice)}</p>
            <Slider
              value={[maxPrice]}
              min={500}
              max={15000}
              step={250}
              onValueChange={([v]) => setMaxPrice(v ?? 15000)}
            />
          </div>
          <div className="w-44">
            <p className="mb-2 text-sm font-medium">Sort by</p>
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="price">Lowest price</SelectItem>
                <SelectItem value="rating">Highest rated</SelectItem>
                <SelectItem value="name">Name</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {list.length === 0 ? (
        <p className="text-muted-foreground">No options under {formatMoney(maxPrice)} — raise the filter.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((o) => (
            <Card key={o.id} className="overflow-hidden pt-0 shadow-card">
              <img src={o.image} alt={o.title} loading="lazy" className="h-40 w-full object-cover" />
              <CardContent className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold leading-tight">{o.title}</h3>
                    <p className="text-sm text-muted-foreground">{o.provider}</p>
                  </div>
                  <span className="flex items-center gap-1 text-sm font-medium">
                    <Star className="size-3.5 fill-current text-primary" />
                    {o.rating}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{o.description}</p>
                <div className="flex flex-wrap gap-1">
                  {o.tags.map((t) => (
                    <Badge key={t} variant="secondary">
                      {t}
                    </Badge>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-lg font-semibold">{formatMoney(o.price)}</span>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Save to wishlist"
                      onClick={() => favorite.mutate(o.title)}
                    >
                      <Heart className="size-4" />
                    </Button>
                    <Button size="sm" onClick={() => navigate({ to: "/payment", search: { option: o.id } })}>
                      Book
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}