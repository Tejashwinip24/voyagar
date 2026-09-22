import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, Sparkles, TriangleAlert } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  mode: z.enum(["login", "signup"]).default("login").catch("login"),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Log in or sign up — Voyagr" },
      {
        name: "description",
        content: "Access your Voyagr trips, itineraries, bookings and expenses.",
      },
      { property: "og:title", content: "Log in or sign up — Voyagr" },
      {
        property: "og:description",
        content: "Access your Voyagr trips, itineraries and bookings.",
      },
    ],
  }),
  component: AuthPage,
});

// Login only requires the fields to be present — the account was already
// validated at signup time, so we don't re-impose signup-strength rules here.
const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const signupSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(80, "Full name is too long"),
    email: z
      .string()
      .trim()
      .min(1, "Email is required")
      .email("Enter a valid email address")
      .max(255),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .max(72, "Password is too long"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FieldErrors = Partial<Record<"fullName" | "email" | "password" | "confirmPassword", string>>;

function isNetworkError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("failed to fetch") ||
    lower.includes("fetch failed") ||
    lower.includes("load failed") ||
    lower.includes("network request failed") ||
    lower.includes("networkerror") ||
    lower.includes("net::err") ||
    lower.includes("err_internet") ||
    lower.includes("unable to connect")
  );
}

function getSupabaseUrl(): string {
  const clientUrl = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
  const serverUrl = typeof process !== "undefined" ? process.env["SUPABASE_URL"] : undefined;
  return clientUrl || serverUrl || "";
}

function friendlyAuthError(message: string, mode: "login" | "signup"): string {
  const lower = message.toLowerCase();
  if (mode === "login" && lower.includes("invalid login credentials")) {
    return "The email or password you entered is incorrect. Please try again.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email before logging in — check your inbox for the confirmation link.";
  }
  if (
    mode === "signup" &&
    (lower.includes("already registered") || lower.includes("already exists"))
  ) {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (isNetworkError(message)) {
    return "We couldn't reach the server. Check your internet connection and try again — and make sure your Supabase project URL is configured correctly.";
  }
  if (lower.includes("rate limit")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  return message;
}

function AuthPage() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [serverReachable, setServerReachable] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  // Probe the Supabase host so a broken or misconfigured project URL surfaces
  // as an actionable warning instead of a bare "Failed to fetch" on submit.
  useEffect(() => {
    const base = getSupabaseUrl();
    if (!base) return;
    let cancelled = false;
    fetch(`${base}/auth/v1/health`, { method: "GET", cache: "no-store" })
      .then(() => {
        if (!cancelled) setServerReachable(true);
      })
      .catch(() => {
        if (!cancelled) setServerReachable(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Switching between Log in / Sign up: clear stale errors and sensitive
  // password fields, but keep the email the person already typed.
  useEffect(() => {
    setFieldErrors({});
    setFormError(null);
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  }, [mode]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (mode === "signup") {
      const parsed = signupSchema.safeParse({ fullName, email, password, confirmPassword });
      if (!parsed.success) {
        const errors: FieldErrors = {};
        for (const issue of parsed.error.issues) {
          const key = issue.path[0] as keyof FieldErrors;
          if (!errors[key]) errors[key] = issue.message;
        }
        setFieldErrors(errors);
        return;
      }
      setFieldErrors({});
      setBusy(true);
      try {
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: parsed.data.fullName },
          },
        });
        if (error) throw error;

        if (data.session) {
          // Project auto-confirms new accounts. Sign the fresh session back
          // out so the person completes an explicit login step, matching
          // Signup → Account created → Login → Dashboard.
          await supabase.auth.signOut();
          toast.success("Account created! Please log in with your new password.");
        } else if (data.user) {
          // Project requires email confirmation before a session is issued.
          toast.success(
            "Account created! We've sent a confirmation link to your email — check your inbox, then log in.",
          );
        } else {
          toast.success("Account created! Please log in with your new password.");
        }
        setPassword("");
        setConfirmPassword("");
        navigate({ to: "/auth", search: { mode: "login" } });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not create your account.";
        setFormError(friendlyAuthError(message, "signup"));
      } finally {
        setBusy(false);
      }
      return;
    }

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FieldErrors;
        if (!errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (error) throw error;
      toast.success("Welcome back!");
      navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Authentication failed";
      setFormError(friendlyAuthError(message, "login"));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setFormError(null);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      toast.error("Google sign-in failed. Please try again.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="gradient-hero hidden flex-col justify-between p-12 text-primary-foreground lg:flex">
        <Link to="/" className="flex items-center gap-2 text-lg font-semibold">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary-foreground/15">
            <Sparkles className="size-4" />
          </span>
          Voyagr
        </Link>
        <div>
          <h2 className="max-w-md text-4xl font-semibold tracking-tight">
            Your next trip, planned before your coffee goes cold.
          </h2>
          <p className="mt-4 max-w-md text-primary-foreground/85">
            AI itineraries, live options, bookings and budgets — all in a single dashboard.
          </p>
        </div>
        <p className="text-sm text-primary-foreground/70">
          Trusted by travellers across 40+ cities.
        </p>
      </div>

      <div className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md shadow-card">
          <CardHeader>
            <CardTitle className="text-2xl">
              {mode === "signup" ? "Create your account" : "Welcome back"}
            </CardTitle>
            <CardDescription>
              {mode === "signup"
                ? "Start planning smarter trips in under a minute."
                : "Log in to pick up where you left off."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <Tabs value={mode}>
              <TabsList className="w-full">
                <TabsTrigger value="login" asChild>
                  <Link to="/auth" search={{ mode: "login" }}>
                    Log in
                  </Link>
                </TabsTrigger>
                <TabsTrigger value="signup" asChild>
                  <Link to="/auth" search={{ mode: "signup" }}>
                    Sign up
                  </Link>
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {serverReachable === false && (
              <Alert variant="destructive">
                <TriangleAlert className="size-4" />
                <AlertDescription>
                  Can&apos;t reach your Supabase server at{" "}
                  <span className="break-all font-mono">{getSupabaseUrl() || "unknown"}</span>. Check
                  the SUPABASE_URL / VITE_SUPABASE_URL values in your .env file, then refresh.
                </AlertDescription>
              </Alert>
            )}

            {formError && (
              <Alert variant="destructive">
                <TriangleAlert className="size-4" />
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={submit} noValidate className="space-y-4">
              {mode === "signup" && (
                <div className="space-y-2">
                  <Label htmlFor="name">Full name</Label>
                  <Input
                    id="name"
                    value={fullName}
                    maxLength={80}
                    aria-invalid={!!fieldErrors.fullName}
                    className={cn(
                      fieldErrors.fullName && "border-destructive focus-visible:ring-destructive",
                    )}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (fieldErrors.fullName)
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.fullName;
                          return next;
                        });
                    }}
                    placeholder="Ananya Rao"
                  />
                  {fieldErrors.fullName && (
                    <p className="text-xs text-destructive">{fieldErrors.fullName}</p>
                  )}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  maxLength={255}
                  aria-invalid={!!fieldErrors.email}
                  className={cn(
                    fieldErrors.email && "border-destructive focus-visible:ring-destructive",
                  )}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email)
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.email;
                        return next;
                      });
                  }}
                  placeholder="you@example.com"
                />
                {fieldErrors.email && (
                  <p className="text-xs text-destructive">{fieldErrors.email}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    value={password}
                    maxLength={72}
                    aria-invalid={!!fieldErrors.password}
                    className={cn(
                      "pr-10",
                      fieldErrors.password && "border-destructive focus-visible:ring-destructive",
                    )}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password)
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.password;
                          return next;
                        });
                    }}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-xs text-destructive">{fieldErrors.password}</p>
                )}
              </div>
              {mode === "signup" && (
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm password</Label>
                  <div className="relative">
                    <Input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={confirmPassword}
                      maxLength={72}
                      aria-invalid={!!fieldErrors.confirmPassword}
                      className={cn(
                        "pr-10",
                        fieldErrors.confirmPassword &&
                          "border-destructive focus-visible:ring-destructive",
                      )}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (fieldErrors.confirmPassword)
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next.confirmPassword;
                            return next;
                          });
                      }}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && (
                    <p className="text-xs text-destructive">{fieldErrors.confirmPassword}</p>
                  )}
                </div>
              )}
              <Button type="submit" className="w-full" disabled={busy}>
                {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
                {mode === "signup" ? "Create account" : "Log in"}
              </Button>
            </form>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" /> or{" "}
              <span className="h-px flex-1 bg-border" />
            </div>

            <Button
              variant="outline"
              className="w-full"
              onClick={() => void google()}
              disabled={busy}
            >
              Continue with Google
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              {mode === "signup" ? (
                <>
                  Already have an account?{" "}
                  <Link
                    to="/auth"
                    search={{ mode: "login" }}
                    className="font-medium hover:text-foreground"
                  >
                    Log in
                  </Link>
                </>
              ) : (
                <>
                  Don&apos;t have an account?{" "}
                  <Link
                    to="/auth"
                    search={{ mode: "signup" }}
                    className="font-medium hover:text-foreground"
                  >
                    Create one
                  </Link>
                </>
              )}
            </p>
            <p className="text-center text-xs text-muted-foreground">
              <Link to="/" className="hover:text-foreground">
                Back to home
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}