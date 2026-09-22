import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Voyagr AI Travel Planner" },
      { name: "description", content: "How Voyagr's AI planning, bookings, payments and expense tracking work." },
      { property: "og:title", content: "FAQ — Voyagr AI Travel Planner" },
      { property: "og:description", content: "Answers about planning, booking and payments on Voyagr." },
    ],
  }),
  component: Faq,
});

const faqs = [
  {
    q: "How does the AI build my itinerary?",
    a: "It reads your destination, dates, budget, group size and preferences, then produces a day-by-day plan with morning, afternoon and evening blocks plus estimated costs.",
  },
  {
    q: "Are the bookings real?",
    a: "No. Bookings and payments are a realistic demo experience — no money moves and no card details are stored.",
  },
  {
    q: "Where does the weather data come from?",
    a: "Live forecasts are fetched for your destination and refreshed automatically on your dashboard.",
  },
  {
    q: "Can I export my plan?",
    a: "Yes — every itinerary can be printed or downloaded as a PDF from the itinerary page.",
  },
  {
    q: "Is my data private?",
    a: "Your trips, bookings and expenses are protected by row-level security, so only your account can read them.",
  },
];

function Faq() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-4xl font-semibold tracking-tight">Frequently asked questions</h1>
      <Accordion type="single" collapsible className="mt-8">
        {faqs.map((f) => (
          <AccordionItem key={f.q} value={f.q}>
            <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
            <AccordionContent>{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <Button asChild variant="outline" className="mt-8">
        <Link to="/">Back to home</Link>
      </Button>
    </div>
  );
}