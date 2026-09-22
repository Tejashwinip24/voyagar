import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app-shell";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) throw redirect({ to: "/auth" });

    let user: User | null = null;
    try {
      const { data: userData, error } = await supabase.auth.getUser();
      if (!error) user = userData.user;
    } catch (err) {
      // A network failure while verifying the token (e.g. the Supabase host is
      // unreachable) must not crash the page into the error boundary — bounce
      // to /auth, where the login form explains what went wrong.
      console.error("[auth] Could not verify the session:", err);
    }

    if (!user) throw redirect({ to: "/auth" });
    return { user };
  },
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});