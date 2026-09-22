import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Trip = Tables<"trips">;
export type ItineraryDay = Tables<"itinerary_days">;
export type Booking = Tables<"bookings">;
export type Expense = Tables<"expenses">;
export type Favorite = Tables<"favorites">;
export type Profile = Tables<"profiles">;

function unwrap<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return (data ?? []) as T;
}

export const tripsQuery = () =>
  queryOptions({
    queryKey: ["trips"],
    queryFn: async () =>
      unwrap<Trip[]>(await supabase.from("trips").select("*").order("created_at", { ascending: false })),
  });

export const tripQuery = (id: string | null) =>
  queryOptions({
    queryKey: ["trip", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("trips").select("*").eq("id", id!).maybeSingle();
      if (error) throw new Error(error.message);
      return data as Trip | null;
    },
  });

export const itineraryQuery = (tripId: string | null) =>
  queryOptions({
    queryKey: ["itinerary", tripId],
    enabled: !!tripId,
    queryFn: async () =>
      unwrap<ItineraryDay[]>(
        await supabase
          .from("itinerary_days")
          .select("*")
          .eq("trip_id", tripId!)
          .order("day_number", { ascending: true }),
      ),
  });

export const bookingsQuery = () =>
  queryOptions({
    queryKey: ["bookings"],
    queryFn: async () =>
      unwrap<Booking[]>(
        await supabase.from("bookings").select("*").order("created_at", { ascending: false }),
      ),
  });

export const expensesQuery = (tripId?: string | null) =>
  queryOptions({
    queryKey: ["expenses", tripId ?? "all"],
    queryFn: async () => {
      let q = supabase.from("expenses").select("*").order("spent_on", { ascending: false });
      if (tripId) q = q.eq("trip_id", tripId);
      return unwrap<Expense[]>(await q);
    },
  });

export const favoritesQuery = () =>
  queryOptions({
    queryKey: ["favorites"],
    queryFn: async () =>
      unwrap<Favorite[]>(
        await supabase.from("favorites").select("*").order("created_at", { ascending: false }),
      ),
  });

export const profileQuery = () =>
  queryOptions({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", auth.user.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data as Profile | null;
    },
  });