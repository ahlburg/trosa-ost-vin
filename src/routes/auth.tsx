import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GenreImage } from "@/components/GenreImage";

const ADMIN_PATH = "/admin/provningar";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Logga in | Trosa Ost & Vin" },
      { name: "description", content: "Logga in till administrationen för Trosa Ost & Vin." },
      { property: "og:title", content: "Logga in | Trosa Ost & Vin" },
      { property: "og:description", content: "Administration av kommande ost- och vinprovningar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: ADMIN_PATH, replace: true });
    });
  }, [navigate]);

  async function goToAdmin() {
    await navigate({ to: ADMIN_PATH, replace: true });
  }

  async function handleEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    if (!email || password.length < 8 || password.length > 72) {
      toast.error("Ange en giltig e-postadress och ett lösenord på 8–72 tecken.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        toast.error("E-postadressen eller lösenordet stämmer inte.");
        return;
      }
      await goToAdmin();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto flex max-w-6xl flex-col items-center px-6 py-16 md:py-24">
      <GenreImage subject="cheese" className="max-w-md" />
      <div className="w-full max-w-md border border-border bg-card p-7 md:p-9">
        <p className="text-sm uppercase tracking-[0.25em] text-muted-foreground">Administration</p>
        <h1 className="mt-3 text-4xl text-primary">Logga in</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          För dig som administrerar Trosa Ost &amp; Vin: provningar, bokningar och vinlistan.
        </p>

        <form className="mt-7 space-y-4" onSubmit={handleEmail}>
          <div>
            <label className="mb-2 block text-sm font-medium" htmlFor="auth-email">E-post</label>
            <Input id="auth-email" name="email" type="email" autoComplete="email" maxLength={255} required />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium" htmlFor="auth-password">Lösenord</label>
            <Input id="auth-password" name="password" type="password" autoComplete="current-password" minLength={8} maxLength={72} required />
          </div>
          <Button className="w-full" type="submit" disabled={busy}>
            {busy ? "Vänta …" : "Logga in"}
          </Button>
        </form>
      </div>
    </section>
  );
}
