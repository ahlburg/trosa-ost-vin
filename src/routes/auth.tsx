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
      { name: "description", content: "Logga in till provningshanteringen för Trosa Ost & Vin." },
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
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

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
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          toast.error("E-postadressen eller lösenordet stämmer inte.");
          return;
        }
        await goToAdmin();
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (error) {
          toast.error("Kontot kunde inte skapas. Försök igen eller logga in.");
          return;
        }
        setConfirmationSent(true);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto flex max-w-6xl flex-col items-center px-6 py-16 md:py-24">
      <GenreImage subject="cheese" className="max-w-md" />
      <div className="w-full max-w-md border border-border bg-card p-7 md:p-9">
        <p className="text-sm uppercase tracking-[0.25em] text-muted-foreground">Provningshantering</p>
        <h1 className="mt-3 text-4xl text-primary">{mode === "signin" ? "Logga in" : "Skapa konto"}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          För dig som administrerar Trosa Ost &amp; Vin och barens kommande provningar.
        </p>

        {confirmationSent ? (
          <div role="status" className="mt-7 border border-primary bg-background p-5">
            <h2 className="text-2xl text-primary">Kontrollera din e-post</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Öppna bekräftelselänken i mejlet. Därefter kan du logga in och hantera provningarna.
            </p>
            <Button className="mt-5" variant="outline" onClick={() => { setConfirmationSent(false); setMode("signin"); }}>
              Till inloggningen
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-7 grid grid-cols-2 border-b border-border">
              <button type="button" className={`border-b-2 py-3 text-sm ${mode === "signin" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`} onClick={() => setMode("signin")}>Logga in</button>
              <button type="button" className={`border-b-2 py-3 text-sm ${mode === "signup" ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`} onClick={() => setMode("signup")}>Skapa konto</button>
            </div>
            <form className="mt-6 space-y-4" onSubmit={handleEmail}>
              <div>
                <label className="mb-2 block text-sm font-medium" htmlFor="auth-email">E-post</label>
                <Input id="auth-email" name="email" type="email" autoComplete="email" maxLength={255} required />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium" htmlFor="auth-password">Lösenord</label>
                <Input id="auth-password" name="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} maxLength={72} required />
              </div>
              <Button className="w-full" type="submit" disabled={busy}>
                {busy ? "Vänta …" : mode === "signin" ? "Logga in med e-post" : "Skapa konto"}
              </Button>
            </form>

          </>
        )}
      </div>
    </section>
  );
}
