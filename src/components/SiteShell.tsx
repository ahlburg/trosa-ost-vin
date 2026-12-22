import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Fragment, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { FaFacebookF, FaInstagram, FaTiktok, FaWhatsapp } from "react-icons/fa6";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LocLink, useT, type PageKey } from "@/lib/i18n";
import { SOCIAL_LINKS } from "@/lib/site";

const SOCIAL_ICONS = { Instagram: FaInstagram, Facebook: FaFacebookF, TikTok: FaTiktok, WhatsApp: FaWhatsapp } as const;

const NAV_PAGES = ["home", "menu", "wines", "gift", "about", "visit"] as const satisfies readonly PageKey[];

export function SiteShell({ children, user }: { children: ReactNode; user: User | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const t = useT();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col font-sans">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3 lg:flex-nowrap">
          <LocLink page="home" className="shrink-0" aria-label="Trosa Ost & Vin">
            <img src="/images/logo.png" alt="Trosa Ost & Vin" width={272} height={260} className="h-20 w-auto md:h-24" />
          </LocLink>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 lg:flex-nowrap lg:gap-x-6">
            <nav aria-label={t.nav.label} className="flex flex-wrap items-center gap-x-5 gap-y-2 lg:flex-nowrap lg:whitespace-nowrap text-sm font-medium uppercase tracking-widest">
              {NAV_PAGES.map((page, index) => (
                <Fragment key={page}>
                  {index > 0 && <span aria-hidden="true" className="hidden h-4 w-px bg-border lg:block" />}
                  <LocLink
                    page={page}
                    className="border-b-2 border-transparent pb-1 text-foreground hover:text-primary data-[status=active]:border-primary data-[status=active]:text-primary"
                    activeOptions={{ exact: true }}
                  >
                    {t.nav[page]}
                  </LocLink>
                </Fragment>
              ))}
            </nav>
            <Button asChild size="sm" className="uppercase tracking-widest">
              <LocLink page="tastings">{t.nav.tastings}</LocLink>
            </Button>
            <LanguageSwitcher />
          </div>
        </div>
        {user ? (
          <div className="border-t border-border bg-secondary/50">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-2 px-6 py-2">
              <span className="mr-auto text-xs uppercase tracking-widest text-muted-foreground">Administration</span>
              <Button asChild variant="outline" size="sm">
                <Link to="/admin/provningar">Hantera provningar</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/admin/vin">Hantera viner</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/admin/bord">Hantera bord</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/admin/texter">Texter</Link>
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={handleSignOut}>Logga ut</Button>
            </div>
          </div>
        ) : null}
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-ink text-ink-foreground">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-10 text-sm sm:grid-cols-3">
          <div>
            <p className="font-display text-xl">Trosa Ost &amp; Vin</p>
            <ul className="mt-4 flex gap-3" aria-label={t.shell.social}>
              {SOCIAL_LINKS.map(({ name, href }) => {
                const Icon = SOCIAL_ICONS[name];
                return (
                  <li key={name}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.shell.newTab(name)}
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
          <p>{t.shell.hours[0]}<br />{t.shell.hours[1]}<br />{t.shell.hours[2]}</p>
        </div>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 pb-6 text-xs text-ink-foreground/60">
          <p>© {new Date().getFullYear()} Trosa Ost &amp; Vin</p>
          {!user && (
            <Link to="/auth" className="hover:text-ink-foreground">
              {t.shell.staff}
            </Link>
          )}
        </div>
      </footer>
    </div>
  );
}
