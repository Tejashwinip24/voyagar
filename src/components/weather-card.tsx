import { useQuery } from "@tanstack/react-query";
import { CloudSun, MapPin } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type Weather = {
  place: string;
  temp: number;
  wind: number;
  code: number;
  daily: { date: string; max: number; min: number }[];
};

const codeLabel = (code: number) => {
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Foggy";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Showers";
  return "Thunderstorms";
};

async function fetchWeather(destination: string): Promise<Weather | null> {
  const geo = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=${encodeURIComponent(
      destination,
    )}`,
  ).then((r) => r.json() as Promise<{ results?: { latitude: number; longitude: number; name: string; country?: string }[] }>);
  const place = geo.results?.[0];
  if (!place) return null;

  const wx = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&forecast_days=4&timezone=auto`,
  ).then(
    (r) =>
      r.json() as Promise<{
        current: { temperature_2m: number; weather_code: number; wind_speed_10m: number };
        daily: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[] };
      }>,
  );

  return {
    place: [place.name, place.country].filter(Boolean).join(", "),
    temp: Math.round(wx.current.temperature_2m),
    wind: Math.round(wx.current.wind_speed_10m),
    code: wx.current.weather_code,
    daily: wx.daily.time.slice(0, 4).map((date, i) => ({
      date,
      max: Math.round(wx.daily.temperature_2m_max[i] ?? 0),
      min: Math.round(wx.daily.temperature_2m_min[i] ?? 0),
    })),
  };
}

export function WeatherCard({ destination }: { destination: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["weather", destination],
    queryFn: () => fetchWeather(destination),
    staleTime: 1000 * 60 * 30,
  });

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <CloudSun className="size-4 text-primary" /> Weather
        </CardTitle>
        <CardDescription className="flex items-center gap-1">
          <MapPin className="size-3" /> {data?.place ?? destination}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : data ? (
          <>
            <p className="text-4xl font-semibold">{data.temp}°C</p>
            <p className="text-sm text-muted-foreground">
              {codeLabel(data.code)} · wind {data.wind} km/h
            </p>
            <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
              {data.daily.map((d) => (
                <div key={d.date} className="rounded-lg bg-muted p-2">
                  <p className="text-muted-foreground">
                    {new Date(d.date).toLocaleDateString("en-IN", { weekday: "short" })}
                  </p>
                  <p className="font-medium">
                    {d.max}° / {d.min}°
                  </p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Weather unavailable for this destination.</p>
        )}
      </CardContent>
    </Card>
  );
}