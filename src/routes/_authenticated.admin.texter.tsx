import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ComboEditor } from "@/components/ComboEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { dictionaries } from "@/lib/i18n";
import { MENU_PATH, TEXT_GROUPS, applyOverrides, defaultValue, parseMenu, type Locale, type MenuSection } from "@/lib/site-texts";
import { siteTextsQuery } from "@/lib/site-texts-query";
import { saveSiteTexts } from "@/lib/site-texts.functions";

export const Route = createFileRoute("/_authenticated/admin/texter")({
  loader: ({ context }) => context.queryClient.ensureQueryData(siteTextsQuery),
  head: () => ({
    meta: [
      { title: "Texter | Trosa Ost & Vin" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminTextsPage,
});

const LOCALES: { locale: Locale; label: string }[] = [
  { locale: "sv", label: "Svenska" },
  { locale: "en", label: "English" },
];

function AdminTextsPage() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-12 md:py-16">
      <div className="border-b border-border pb-8">
        <p className="text-sm uppercase tracking-[0.25em] text-muted-foreground">Administration</p>
        <h1 className="mt-2 text-4xl text-primary md:text-5xl">Texter på sajten</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Ändra menyn och sidornas texter på svenska och engelska. Ändringarna syns direkt på sajten när du sparat.
          Vill du gå tillbaka till originaltexten klickar du på pilen bredvid fältet.
        </p>
        <nav className="mt-3 flex gap-4 text-sm">
          <Link to="/admin/vin" className="text-muted-foreground underline underline-offset-2">Hantera viner</Link>
          <Link to="/admin/provningar" className="text-muted-foreground underline underline-offset-2">Provningar</Link>
          <Link to="/admin/bord" className="text-muted-foreground underline underline-offset-2">Bord</Link>
        </nav>
      </div>
      <MenuEditor />
      <ComboEditor />
      <TextEditor />
    </section>
  );
}

// ---------- Menyn ----------

function MenuEditor() {
  const queryClient = useQueryClient();
  const { data: rows = [] } = useQuery(siteTextsQuery);
  const save = useServerFn(saveSiteTexts);
  const [locale, setLocale] = useState<Locale>("sv");
  const [drafts, setDrafts] = useState<Partial<Record<Locale, MenuSection[]>>>({});
  const [busy, setBusy] = useState(false);

  const saved = (l: Locale): MenuSection[] => applyOverrides(dictionaries[l], l, rows).menuPage.sections;
  const sections = drafts[locale] ?? saved(locale);
  const dirty = JSON.stringify(sections) !== JSON.stringify(saved(locale));

  const update = (next: MenuSection[]) => setDrafts((d) => ({ ...d, [locale]: next }));
  const setSection = (i: number, patch: Partial<MenuSection>) => update(sections.map((s, k) => (k === i ? { ...s, ...patch } : s)));
  const setItem = (i: number, j: number, col: number, value: string) =>
    update(sections.map((s, k) => (k === i ? { ...s, items: s.items.map((it, m) => (m === j ? it.map((v, c) => (c === col ? value : v)) : it)) } : s)));
  const move = <T,>(arr: T[], from: number, to: number): T[] => {
    if (to < 0 || to >= arr.length) return arr;
    const copy = [...arr];
    const [x] = copy.splice(from, 1);
    copy.splice(to, 0, x as T);
    return copy;
  };

  async function handleSave() {
    const cleaned = sections.map((s) => ({
      ...s,
      title: s.title.trim(),
      subtitle: s.subtitle.trim(),
      items: s.items.map((it) => it.map((v) => v.trim())).filter((it) => it[0] !== ""),
    }));
    if (cleaned.some((s) => s.title === "")) { toast.error("Varje avdelning behöver en rubrik."); return; }
    const isDefault = JSON.stringify(cleaned) === defaultValue(dictionaries[locale], MENU_PATH);
    setBusy(true);
    try {
      await save({
        data: isDefault
          ? { upserts: [], deletes: [{ locale, path: MENU_PATH }] }
          : { upserts: [{ locale, path: MENU_PATH, value: JSON.stringify(cleaned) }], deletes: [] },
      });
      await queryClient.invalidateQueries({ queryKey: siteTextsQuery.queryKey });
      setDrafts((d) => ({ ...d, [locale]: undefined }));
      toast.success("Menyn är sparad.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Menyn kunde inte sparas.");
    } finally {
      setBusy(false);
    }
  }

  function resetMenu() {
    if (!window.confirm("Gå tillbaka till originalmenyn för det här språket? Dina ändringar försvinner när du sparar.")) return;
    update(parseMenu(defaultValue(dictionaries[locale], MENU_PATH)) ?? []);
  }

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl text-primary">Menyn</h2>
        <div role="group" aria-label="Språk" className="flex gap-2">
          {LOCALES.map((x) => (
            <Button key={x.locale} type="button" size="sm" variant={locale === x.locale ? "default" : "outline"} aria-pressed={locale === x.locale} onClick={() => setLocale(x.locale)}>
              {x.label}
            </Button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">Priset skriver du som bara siffror, till exempel 165. Rader utan namn tas bort när du sparar.</p>

      <div className="mt-6 space-y-8">
        {sections.map((s, i) => (
          <div key={i} className="border border-border bg-card p-5">
            <div className="grid gap-3 md:grid-cols-[1fr_2fr_auto]">
              <label className="text-sm font-medium">Avdelning
                <Input className="mt-1" value={s.title} onChange={(e) => setSection(i, { title: e.target.value })} />
              </label>
              <label className="text-sm font-medium">Underrubrik (valfri)
                <Input className="mt-1" value={s.subtitle} onChange={(e) => setSection(i, { subtitle: e.target.value })} />
              </label>
              <div className="flex items-end gap-1">
                <Button type="button" variant="ghost" size="icon" aria-label="Flytta avdelningen upp" onClick={() => update(move(sections, i, i - 1))}><ArrowUp aria-hidden="true" /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Flytta avdelningen ner" onClick={() => update(move(sections, i, i + 1))}><ArrowDown aria-hidden="true" /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Ta bort avdelningen" onClick={() => window.confirm(`Ta bort avdelningen "${s.title}" med alla rader?`) && update(sections.filter((_, k) => k !== i))}><Trash2 aria-hidden="true" /></Button>
              </div>
            </div>

            <ul className="mt-5 space-y-3">
              {s.items.map((it, j) => (
                <li key={j} className="grid gap-2 md:grid-cols-[1.2fr_2fr_6rem_auto]">
                  <Input aria-label="Namn" placeholder="Namn" value={it[0] ?? ""} onChange={(e) => setItem(i, j, 0, e.target.value)} />
                  <Input aria-label="Beskrivning" placeholder="Beskrivning (valfri)" value={it[1] ?? ""} onChange={(e) => setItem(i, j, 1, e.target.value)} />
                  <Input aria-label="Pris" placeholder="Pris" inputMode="numeric" value={it[2] ?? ""} onChange={(e) => setItem(i, j, 2, e.target.value)} />
                  <div className="flex gap-1">
                    <Button type="button" variant="ghost" size="icon" aria-label="Flytta raden upp" onClick={() => setSection(i, { items: move(s.items, j, j - 1) })}><ArrowUp aria-hidden="true" /></Button>
                    <Button type="button" variant="ghost" size="icon" aria-label="Flytta raden ner" onClick={() => setSection(i, { items: move(s.items, j, j + 1) })}><ArrowDown aria-hidden="true" /></Button>
                    <Button type="button" variant="ghost" size="icon" aria-label="Ta bort raden" onClick={() => setSection(i, { items: s.items.filter((_, m) => m !== j) })}><Trash2 aria-hidden="true" /></Button>
                  </div>
                </li>
              ))}
            </ul>
            <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => setSection(i, { items: [...s.items, ["", "", ""]] })}>
              <Plus aria-hidden="true" /> Lägg till rad
            </Button>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button type="button" variant="outline" onClick={() => update([...sections, { title: "", subtitle: "", items: [["", "", ""]] }])}>
          <Plus aria-hidden="true" /> Ny avdelning
        </Button>
        <Button type="button" onClick={handleSave} disabled={busy || !dirty}>{busy ? "Sparar …" : "Spara menyn"}</Button>
        <Button type="button" variant="ghost" onClick={resetMenu}><RotateCcw aria-hidden="true" /> Originalmeny</Button>
      </div>
    </div>
  );
}

// ---------- Övriga texter ----------

function TextEditor() {
  const queryClient = useQueryClient();
  const { data: rows = [] } = useQuery(siteTextsQuery);
  const save = useServerFn(saveSiteTexts);
  const [busy, setBusy] = useState(false);
  const [edits, setEdits] = useState<Record<string, string>>({});

  const effective = useMemo(
    () => ({ sv: applyOverrides(dictionaries.sv, "sv", rows), en: applyOverrides(dictionaries.en, "en", rows) }),
    [rows],
  );
  const cell = (locale: Locale, path: string) => `${locale}|${path}`;
  const current = (locale: Locale, path: string) => edits[cell(locale, path)] ?? defaultValue(effective[locale], path);
  const changed = Object.keys(edits).filter((k) => {
    const [locale, path] = k.split("|") as [Locale, string];
    return edits[k] !== defaultValue(effective[locale], path);
  });

  async function handleSave() {
    const upserts: { locale: Locale; path: string; value: string }[] = [];
    const deletes: { locale: Locale; path: string }[] = [];
    for (const k of changed) {
      const [locale, path] = k.split("|") as [Locale, string];
      const value = edits[k] as string;
      if (value === defaultValue(dictionaries[locale], path)) deletes.push({ locale, path });
      else upserts.push({ locale, path, value });
    }
    setBusy(true);
    try {
      await save({ data: { upserts, deletes } });
      await queryClient.invalidateQueries({ queryKey: siteTextsQuery.queryKey });
      setEdits({});
      toast.success("Texterna är sparade.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Texterna kunde inte sparas.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-14">
      <h2 className="text-3xl text-primary">Sidornas texter</h2>
      <div className="mt-6 space-y-10">
        {TEXT_GROUPS.map((group) => (
          <fieldset key={group.title} className="border-t border-border pt-6">
            <legend className="pr-3 font-display text-2xl text-primary">{group.title}</legend>
            {group.hint && <p className="mb-4 text-sm text-muted-foreground">{group.hint}</p>}
            <div className="space-y-5">
              {group.fields.map((f) => (
                <div key={f.path}>
                  <p className="mb-1.5 text-sm font-medium">{f.label}</p>
                  <div className="grid gap-3 md:grid-cols-2">
                    {LOCALES.map(({ locale, label }) => {
                      const id = `t-${locale}-${f.path}`;
                      const value = current(locale, f.path);
                      const isDefault = value === defaultValue(dictionaries[locale], f.path);
                      return (
                        <div key={locale} className="flex items-start gap-2">
                          <div className="flex-1">
                            <label htmlFor={id} className="sr-only">{f.label} ({label})</label>
                            {f.long ? (
                              <Textarea id={id} rows={3} lang={locale} value={value} onChange={(e) => setEdits((s) => ({ ...s, [cell(locale, f.path)]: e.target.value }))} />
                            ) : (
                              <Input id={id} lang={locale} value={value} onChange={(e) => setEdits((s) => ({ ...s, [cell(locale, f.path)]: e.target.value }))} />
                            )}
                            <p className="mt-1 text-xs text-muted-foreground">{label}{isDefault ? "" : " · ändrad"}</p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Återställ originaltexten (${label})`}
                            title="Återställ originaltexten"
                            disabled={isDefault}
                            onClick={() => setEdits((s) => ({ ...s, [cell(locale, f.path)]: defaultValue(dictionaries[locale], f.path) }))}
                          >
                            <RotateCcw aria-hidden="true" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="sticky bottom-0 mt-10 flex items-center gap-4 border-t border-border bg-background py-4">
        <Button type="button" size="lg" onClick={handleSave} disabled={busy || changed.length === 0}>
          {busy ? "Sparar …" : "Spara texter"}
        </Button>
        <span className="text-sm text-muted-foreground">{changed.length === 0 ? "Inga osparade ändringar." : `${changed.length} osparade ändringar`}</span>
      </div>
    </div>
  );
}
