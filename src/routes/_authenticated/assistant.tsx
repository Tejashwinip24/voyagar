import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { chatWithAssistant } from "@/lib/ai.functions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useActiveTrip } from "@/hooks/use-active-trip";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({
    meta: [
      { title: "AI travel assistant — Voyagr" },
      { name: "description", content: "Ask anything about your trip: visas, food, budgets, hidden gems." },
      { property: "og:title", content: "AI travel assistant — Voyagr" },
      { property: "og:description", content: "Chat with an AI that knows your trip context." },
    ],
  }),
  component: Assistant,
});

type Msg = { role: "user" | "assistant"; content: string };

const starters = [
  "What should I pack?",
  "Suggest a 1-day food crawl",
  "How do I get around cheaply?",
  "Is this budget realistic?",
];

function Assistant() {
  const { trip } = useActiveTrip();
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content: "Hi! I'm your travel assistant. Ask me anything about your trip and I'll keep it practical.",
    },
  ]);
  const [input, setInput] = useState("");

  const send = useMutation({
    mutationFn: async (text: string) => {
      const history = messages.slice(-10);
      const res = await chatWithAssistant({
        data: {
          message: text,
          history,
          trip: trip
            ? {
                source: trip.source,
                destination: trip.destination,
                startDate: trip.start_date,
                endDate: trip.end_date,
                budget: Number(trip.budget),
                travelers: trip.travelers,
                travelType: trip.travel_type,
                transport: trip.transport,
                hotelPreference: trip.hotel_preference,
              }
            : null,
        },
      });
      return res.text;
    },
    onSuccess: (text) => setMessages((m) => [...m, { role: "assistant", content: text }]),
    onError: (e) => toast.error(e.message),
  });

  function submit(text: string) {
    const clean = text.trim().slice(0, 2000);
    if (!clean || send.isPending) return;
    setMessages((m) => [...m, { role: "user", content: clean }]);
    setInput("");
    send.mutate(clean);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
          <Sparkles className="size-6 text-primary" /> AI assistant
        </h1>
        <p className="mt-1 text-muted-foreground">
          {trip ? `Answering with context for ${trip.destination}.` : "Save a trip for tailored answers."}
        </p>
      </div>

      <Card className="shadow-card">
        <CardContent className="space-y-4 pt-6">
          {messages.map((m, i) => (
            <div
              key={i}
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-3 text-sm",
                m.role === "user"
                  ? "ml-auto bg-primary text-primary-foreground"
                  : "bg-muted text-foreground",
              )}
            >
              {m.role === "assistant" ? (
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown>{m.content}</ReactMarkdown>
                </div>
              ) : (
                m.content
              )}
            </div>
          ))}
          {send.isPending && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Thinking…
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        {starters.map((s) => (
          <Button key={s} variant="outline" size="sm" onClick={() => submit(s)}>
            {s}
          </Button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(input);
        }}
        className="flex gap-2"
      >
        <Input
          value={input}
          maxLength={2000}
          placeholder="Ask about visas, weather, food, budget…"
          onChange={(e) => setInput(e.target.value)}
        />
        <Button type="submit" disabled={send.isPending} aria-label="Send">
          <Send className="size-4" />
        </Button>
      </form>
    </div>
  );
}