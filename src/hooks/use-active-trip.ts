import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { tripsQuery, type Trip } from "@/lib/queries";

const KEY = "voyagr:active-trip";

export function useActiveTrip() {
  const { data: trips = [], isLoading } = useQuery(tripsQuery());
  const [id, setId] = useState<string | null>(null);

  useEffect(() => {
    setId(window.localStorage.getItem(KEY));
  }, []);

  const select = useCallback((next: string) => {
    window.localStorage.setItem(KEY, next);
    setId(next);
  }, []);

  const trip: Trip | null = trips.find((t) => t.id === id) ?? trips[0] ?? null;
  return { trip, trips, isLoading, select };
}