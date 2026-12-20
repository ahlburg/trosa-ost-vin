import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Fragment, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { FaFacebookF, FaInstagram, FaTiktok } from "react-icons/fa6";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { SOCIAL_LINKS } from "@/lib/site";

const SOCIAL_ICONS = { Instagram: FaInstagram, Facebook: FaFacebookF, TikTok: FaTiktok } as const;

const nav = [
  { to: "/", label: "Hem" },
  { to: "/meny", label: "Meny" },
  { to: "/vinlista", label: "Vinlista" },
  { to: "/presentkort", label: "Presentkort" },
  { to: "/om-oss", label: "Om oss" },
  { to: "/besok", label: "Besök" },
] as const;

export function SiteShell({ children, user }: { children: ReactNode; user: User | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col font-sans">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <Link to="/" className="font-display text-2xl text-primary">
            Trosa Ost <em>&amp;</em> Vin
          </Link>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <nav aria-label="Huvudmeny" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium uppercase tracking-widest">
              {nav.map((item, index) => (
                <Fragment key={item.to}>
                  {index > 0 && <span aria-hidden="true" className="hidden h-4 w-px bg-border lg:block" />}
                  <Link
                    to={item.to}
                    className="border-b-2 border-transparent pb-1 text-foreground hover:text-primary data-[status=active]:border-primary data-[status=active]:text-primary"
                    activeOptions={{ exact: true }}
                  >
                    {item.label}
                  </Link>
                </Fragment>
              ))}
            </nav>
            <Button asChild size="sm" className="uppercase tracking-widest">
              <Link to="/provningar">Provningar</Link>
            </Button>
            {user ? (
              <div className="flex items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link to="/admin/provningar">Hantera provningar</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to="/admin/vin">Hantera viner</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to="/admin/bord">Hantera bord</Link>
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={handleSignOut}>Logga ut</Button>
              </div>
            ) : null}
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-ink text-ink-foreground">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-10 text-sm sm:grid-cols-3">
          <div>
            <p className="font-display text-xl">Trosa Ost &amp; Vin</p>
            <ul className="mt-4 flex gap-3" aria-label="Sociala medier">
              {SOCIAL_LINKS.map(({ name, href }) => {
                const Icon = SOCIAL_ICONS[name];
                return (
                  <li key={name}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${name} (öppnas i ny flik)`}
                      className="flex size-9 items-center justify-center rounded-full border border-ink-foreground/40 text-ink-foreground/80 transition-colors hover:border-ink-foreground hover:bg-ink-foreground/15 hover:text-ink-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-foreground"
                    >
                      <Icon aria-hidden="true" className="size-4" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
          <p>Östra Långgatan 26<br />619 30 Trosa<br />070-913 11 04</p>
          <p>Ons 11–18<br />Tor–lör 11–21<br />Sön–tis stängt</p>
        </div>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 pb-6 text-xs text-ink-foreground/60">
          <p>© {new Date().getFullYear()} Trosa Ost &amp; Vin</p>
          {!user && (
            <Link to="/auth" className="hover:text-ink-foreground">
              Personal
            </Link>
          )}
        </div>
      </footer>
    </div>
  );
}
