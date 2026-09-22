import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/integrations/supabase/client";
import { getAiSuggestions } from "@/lib/ai.functions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/plan")({
  head: () => ({
    meta: [
      { title: "Plan a trip — Voyagr" },
      { name: "description", content: "Enter your destination, dates, budget and preferences to build a trip." },
      { property: "og:title", content: "Plan a trip — Voyagr" },
      { property: "og:description", content: "Start a new AI-assisted travel plan." },
    ],
  }),
  component: PlanPage,
});

const schema = z.object({
  source: z.string().trim().min(2, "Where are you starting from?").max(120),
  destination: z.string().trim().min(2, "Where are you going?").max(120),
  start_date: z.string().min(1, "Pick a start date"),
  end_date: z.string().min(1, "Pick an end date"),
  budget: z.number().min(0).max(100000000),
  travelers: z.number().int().min(1).max(50),
  travel_type: z.string().max(40),
  transport: z.string().max(40),
  hotel_preference: z.string().max(40),
  notes: z.string().trim().max(1000),
});

function PlanPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    source: "",
    destination: "",
    start_date: "",
    end_date: "",
    budget: "40000",
    travelers: "2",
    travel_type: "couple",
    transport: "flight",
    hotel_preference: "standard",
    notes: "",
  });
  const [advice, setAdvice] = useState("");

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  function parse() {
    const parsed = schema.safeParse({
      ...form,
      budget: Number(form.budget || 0),
      travelers: Number(form.travelers || 1),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check the form");
      return null;
    }
    if (new Date(parsed.data.end_date) < new Date(parsed.data.start_date)) {
      toast.error("End date must be after the start date");
      return null;
    }
    return parsed.data;
  }

  const save = useMutation({
    mutationFn: async () => {
      const data = parse();
      if (!data) throw new Error("invalid");
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("You need to be signed in.");
      const { data: row, error } = await supabase
        .from("trips")
        .insert({ ...data, user_id: auth.user.id })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return row.id as string;
    },
    onSuccess: async (id) => {
      window.localStorage.setItem("voyagr:active-trip", id);
      await queryClient.invalidateQueries({ queryKey: ["trips"] });
      toast.success("Trip created");
      navigate({ to: "/itinerary" });
    },
    onError: (e) => {
      if (e.message !== "invalid") toast.error(e.message);
    },
  });

  const suggest = useMutation({
    mutationFn: async () => {
      const data = parse();
      if (!data) throw new Error("invalid");
      const res = await getAiSuggestions({
        data: {
          trip: {
            source: data.source,
            destination: data.destination,
            startDate: data.start_date,
            endDate: data.end_date,
            budget: data.budget,
            travelers: data.travelers,
            travelType: data.travel_type,
            transport: data.transport,
            hotelPreference: data.hotel_preference,
          },
        },
      });
      return res.text;
    },
    onSuccess: setAdvice,
    onError: (e) => {
      if (e.message !== "invalid") toast.error(e.message);
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Plan a trip</h1>
        <p className="mt-1 text-muted-foreground">
          Tell us the basics — the AI fills in the rest.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="shadow-card lg:col-span-3">
          <CardHeader>
            <CardTitle>Travel details</CardTitle>
            <CardDescription>All fields help the AI tailor its recommendations.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="From" id="source">
              <Input
                id="source"
                value={form.source}
                maxLength={120}
                placeholder="Bengaluru"
                onChange={(e) => set("source")(e.target.value)}
              />
            </Field>
            <Field label="To" id="destination">
              <Input
                id="destination"
                value={form.destination}
                maxLength={120}
                placeholder="Goa"
                onChange={(e) => set("destination")(e.target.value)}
              />
            </Field>
            <Field label="Start date" id="start">
              <Input
                id="start"
                type="date"
                value={form.start_date}
                onChange={(e) => set("start_date")(e.target.value)}
              />
            </Field>
            <Field label="End date" id="end">
              <Input
                id="end"
                type="date"
                value={form.end_date}
                onChange={(e) => set("end_date")(e.target.value)}
              />
            </Field>
            <Field label="Budget (INR)" id="budget">
              <Input
                id="budget"
                type="number"
                min={0}
                value={form.budget}
                onChange={(e) => set("budget")(e.target.value)}
              />
            </Field>
            <Field label="Travellers" id="travelers">
              <Input
                id="travelers"
                type="number"
                min={1}
                max={50}
                value={form.travelers}
                onChange={(e) => set("travelers")(e.target.value)}
              />
            </Field>
            <Field label="Trip type" id="type">
              <Choice
                value={form.travel_type}
                onChange={set("travel_type")}
                options={["solo", "couple", "family", "friends", "business"]}
              />
            </Field>
            <Field label="Transport" id="transport">
              <Choice
                value={form.transport}
                onChange={set("transport")}
                options={["flight", "train", "bus", "car"]}
              />
            </Field>
            <Field label="Hotel preference" id="hotel">
              <Choice
                value={form.hotel_preference}
                onChange={set("hotel_preference")}
                options={["budget", "standard", "luxury"]}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Notes for the AI" id="notes">
                <Textarea
                  id="notes"
                  value={form.notes}
                  maxLength={1000}
                  placeholder="We love seafood, prefer slow mornings, travelling with a toddler…"
                  onChange={(e) => set("notes")(e.target.value)}
                />
              </Field>
            </div>
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <Button onClick={() => save.mutate()} disabled={save.isPending}>
                {save.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                Save trip
              </Button>
              <Button variant="outline" onClick={() => suggest.mutate()} disabled={suggest.isPending}>
                {suggest.isPending ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <Sparkles className="mr-2 size-4" />
                )}
                Get AI suggestions
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" /> AI suggestions
            </CardTitle>
            <CardDescription>Places, budget split, packing list and safety tips.</CardDescription>
          </CardHeader>
          <CardContent>
            {suggest.isPending ? (
              <p className="text-sm text-muted-foreground">Thinking about your trip…</p>
            ) : advice ? (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>{advice}</ReactMarkdown>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Fill in the form and tap “Get AI suggestions”.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function Choice({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o} value={o} className="capitalize">
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}