import { Link, useRouterState } from "@tanstack/react-router";

import { dictionaries, isStaffPath, localeFromPath, pageKeyFromPath, pagePath, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// Nationsflaggor som enkla SVG:er.
function SwedenFlag() {
  return (
    <svg viewBox="0 0 16 10" aria-hidden="true" className="h-full w-full">
      <rect width="16" height="10" fill="#006AA7" />
      <rect x="5" width="2" height="10" fill="#FECC00" />
      <rect y="4" width="16" height="2" fill="#FECC00" />
    </svg>
  );
}

function UkFlag() {
  return (
    <svg viewBox="0 0 60 30" aria-hidden="true" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <clipPath id="uk-s"><path d="M0,0 v30 h60 v-30 z" /></clipPath>
      <clipPath id="uk-t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
      <g clipPath="url(#uk-s)">
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#uk-t)" stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}

const LOCALES: { locale: Locale; Flag: () => React.JSX.Element }[] = [
  { locale: "sv", Flag: SwedenFlag },
  { locale: "en", Flag: UkFlag },
];

export function LanguageSwitcher() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (isStaffPath(pathname)) return null; // personalens sidor finns bara på svenska
  const current = localeFromPath(pathname);
  const page = pageKeyFromPath(pathname) ?? "home";
  const t = dictionaries[current];

  return (
    <ul aria-label={t.lang.label} className="flex items-center gap-2">
      {LOCALES.map(({ locale, Flag }) => {
        const active = locale === current;
        const name = dictionaries[locale].lang[locale];
        return (
          <li key={locale}>
            <Link
              to={pagePath(page, locale) as "/"}
              lang={locale}
              hrefLang={locale}
              aria-label={active ? name : t.lang.switchTo(name)}
              aria-current={active ? "true" : undefined}
              title={name}
              className={cn(
                "block h-5 w-8 overflow-hidden rounded-[3px] border transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                active ? "border-primary opacity-100 ring-1 ring-primary" : "border-border opacity-60 hover:opacity-100",
              )}
            >
              <Flag />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
