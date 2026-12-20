import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw redirect({ to: "/auth" });
  },
  pendingComponent: () => (
    <p className="mx-auto max-w-3xl px-6 py-24 text-muted-foreground" role="status">Laddar …</p>
  ),
  component: () => <Outlet />,
});
