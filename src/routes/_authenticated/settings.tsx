import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useTheme } from "@/components/theme-provider";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Voyagr" },
      { name: "description", content: "Appearance, currency and notification preferences for your account." },
      { property: "og:title", content: "Settings — Voyagr" },
      { property: "og:description", content: "Manage your Voyagr preferences." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { theme, toggle } = useTheme();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
          <CardDescription>These are stored on this device.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="dark">Dark mode</Label>
            <Switch id="dark" checked={theme === "dark"} onCheckedChange={toggle} />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <Label htmlFor="price">Price drop alerts</Label>
            <Switch id="price" defaultChecked />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="weather">Weather warnings</Label>
            <Switch id="weather" defaultChecked />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="digest">Weekly trip digest</Label>
            <Switch id="digest" />
          </div>
          <Separator />
          <p className="text-sm text-muted-foreground">
            Currency is fixed to INR (₹) in this version. Payments are a demo experience only.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}