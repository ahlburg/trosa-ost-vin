// Språkstöd: svenska är standard, engelska ligger under /en/.
import { Link, useRouterState } from "@tanstack/react-router";
import type { ComponentProps } from "react";

import { sv, type Dict } from "./sv";
import { en } from "./en";

export type Locale = "sv" | "en";
export const dictionaries: Record<Locale, Dict> = { sv, en };

export const PAGE_PATHS = {
  home: { sv: "/", en: "/en" },
  menu: { sv: "/meny", en: "/en/menu" },
  wines: { sv: "/vinlista", en: "/en/wine-list" },
  tastings: { sv: "/provningar", en: "/en/tastings" },
  gift: { sv: "/presentkort", en: "/en/gift-cards" },
  about: { sv: "/om-oss", en: "/en/about" },
  visit: { sv: "/besok", en: "/en/visit" },
  book: { sv: "/boka-bord", en: "/en/book-a-table" },
} as const;
export type PageKey = keyof typeof PAGE_PATHS;

function normalize(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

export function localeFromPath(pathname: string): Locale {
  const p = normalize(pathname);
  return p === "/en" || p.startsWith("/en/") ? "en" : "sv";
}

export function pageKeyFromPath(pathname: string): PageKey | null {
  const p = normalize(pathname);
  for (const key of Object.keys(PAGE_PATHS) as PageKey[]) {
    if (PAGE_PATHS[key].sv === p || PAGE_PATHS[key].en === p) return key;
  }
  return null;
}

export function pagePath(key: PageKey, locale: Locale): string {
  return PAGE_PATHS[key][locale];
}

/** Sidor som bara finns på svenska (personalens delar). */
export function isStaffPath(pathname: string): boolean {
  return pathname.startsWith("/admin") || pathname.startsWith("/auth");
}

export function useLocale(): Locale {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return localeFromPath(pathname);
}

export function useT(): Dict {
  return dictionaries[useLocale()];
}

type LocLinkProps = Omit<ComponentProps<typeof Link>, "to"> & { page: PageKey };

/** Länk till en publik sida på besökarens språk. */
export function LocLink({ page, ...props }: LocLinkProps) {
  const locale = useLocale();
  return <Link {...props} to={pagePath(page, locale) as "/"} />;
}

/** Meta- och språklänkar för en sida. hreflang tas bara med om VITE_SITE_URL är satt. */
export function pageHead(locale: Locale, key: PageKey, card: "summary" | "summary_large_image" = "summary_large_image") {
  const t = dictionaries[locale];
  const m = t.meta[key];
  const site = (import.meta.env["VITE_SITE_URL"] as string | undefined)?.replace(/\/+$/, "");
  return {
    meta: [
      { title: m.title },
      { name: "description", content: m.description },
      { property: "og:title", content: m.title },
      { property: "og:description", content: m.description },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: t.ogLocale },
      { name: "twitter:card", content: card },
    ],
    links: site
      ? [
          { rel: "alternate", hrefLang: "sv", href: `${site}${PAGE_PATHS[key].sv}` },
          { rel: "alternate", hrefLang: "en", href: `${site}${PAGE_PATHS[key].en}` },
          { rel: "alternate", hrefLang: "x-default", href: `${site}${PAGE_PATHS[key].sv}` },
        ]
      : [],
  };
}
