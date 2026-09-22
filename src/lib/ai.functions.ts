import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const TripContext = z.object({
  source: z.string().max(120).default(""),
  destination: z.string().min(1).max(120),
  startDate: z.string().max(40).default(""),
  endDate: z.string().max(40).default(""),
  budget: z.number().nonnegative().max(100000000).default(0),
  travelers: z.number().int().min(1).max(50).default(1),
  travelType: z.string().max(40).default("solo"),
  transport: z.string().max(40).default("flight"),
  hotelPreference: z.string().max(40).default("standard"),
});

const SuggestInput = z.object({ trip: TripContext });

const ChatInput = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
    .max(20)
    .default([]),
  trip: TripContext.nullable().default(null),
});

const ItineraryInput = z.object({ trip: TripContext, days: z.number().int().min(1).max(21) });

function tripLine(t: z.infer<typeof TripContext>) {
  return `From: ${t.source || "unspecified"}; To: ${t.destination}; Dates: ${t.startDate || "flexible"} to ${
    t.endDate || "flexible"
  }; Budget: INR ${t.budget}; Travellers: ${t.travelers}; Trip type: ${t.travelType}; Transport: ${
    t.transport
  }; Hotel preference: ${t.hotelPreference}.`;
}

export const getAiSuggestions = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => SuggestInput.parse(input))
  .handler(async ({ data }) => {
    const { runAI } = await import("./ai.server");
    const text = await runAI(
      "You are a concise, practical Indian travel expert. Reply in GitHub-flavoured markdown. Keep the whole answer under 400 words. Use INR for money.",
      `Give travel advice for this trip.\n${tripLine(data.trip)}\n\nUse these exact sections as level-3 markdown headings: Best places to visit, Budget breakdown, Packing list, Best travel dates, Nearby attractions, Food to try, Safety tips. Use short bullet points.`,
    );
    return { text };
  });

export const chatWithAssistant = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ChatInput.parse(input))
  .handler(async ({ data }) => {
    const { runAI } = await import("./ai.server");
    const context = data.trip ? `Current trip context: ${tripLine(data.trip)}` : "No trip saved yet.";
    const transcript = data.history
      .map((m) => `${m.role === "user" ? "Traveller" : "Assistant"}: ${m.content}`)
      .join("\n");
    const text = await runAI(
      "You are Voyagr, a friendly AI travel assistant. Answer in plain markdown, under 250 words, with concrete, actionable advice. Money in INR.",
      `${context}\n\nConversation so far:\n${transcript}\n\nTraveller: ${data.message}`,
    );
    return { text };
  });

const DaySchema = z.object({
  day: z.number(),
  title: z.string().default(""),
  morning: z.string().default(""),
  afternoon: z.string().default(""),
  evening: z.string().default(""),
  hotel: z.string().default(""),
  travel: z.string().default(""),
  cost: z.number().default(0),
});

export const generateItinerary = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ItineraryInput.parse(input))
  .handler(async ({ data }) => {
    const { runAI } = await import("./ai.server");
    const raw = await runAI(
      "You output ONLY valid minified JSON. No markdown fences, no commentary.",
      `Build a ${data.days}-day travel itinerary. ${tripLine(data.trip)}\n\nReturn JSON of shape {"days":[{"day":1,"title":"","morning":"","afternoon":"","evening":"","hotel":"","travel":"","cost":0}]}. cost is estimated INR for that day for the whole group. Keep each field under 220 characters.`,
    );
    const cleaned = raw
      .replace(/^```(?:json)?/i, "")
      .replace(/```$/, "")
      .trim();
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      throw new Error("The AI returned an unexpected format. Please try again.");
    }
    const result = z.object({ days: z.array(DaySchema).min(1) }).safeParse(parsed);
    if (!result.success) throw new Error("The AI returned an unexpected format. Please try again.");
    return result.data;
  });