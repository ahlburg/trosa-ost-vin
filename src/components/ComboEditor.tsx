import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dictionaries } from "@/lib/i18n";
import { COMBOS_PATH, MAX_TEXT_LENGTH, applyOverrides, emptyCombo, parseCombos, type Combo, type ComboPair, type Locale } from "@/lib/site-texts";
import { siteTextsQuery } from "@/lib/site-texts-query";
import { saveSiteTexts } from "@/lib/site-texts.functions";
import { winesQuery } from "@/pages/WinesPage";

const LOCALES: { locale: Locale; label: string }[] = [
  { locale: "sv", label: "Svenska" },
  { locale: "en", label: "English" },
];

export function ComboEditor() {
  const queryClient = useQueryClient();
  const { data: rows = [] } = useQuery(siteTextsQuery);
  const { data: wineList } = useQuery(winesQuery);
  const save = useServerFn(saveSiteTexts);
  const [locale, setLocale] = useState<Locale>("sv");
  const [drafts, setDrafts] = useState<Partial<Record<Locale, Combo[]>>>({});
  const [busy, setBusy] = useState(false);

  const saved = (l: Locale) => applyOverrides(dictionaries[l], l, rows).menuPage.combos;
  const combos = drafts[locale] ?? saved(locale);
  const swedish = drafts.sv ?? saved("sv");
  const dirty = JSON.stringify(combos) !== JSON.stringify(saved(locale));

  // Förslag från vinlistan. Det går också att skriva fritt.
  const wineNames = [...new Set((wineList?.wines ?? []).filter((w) => !w.sold_out).map((w) => [w.name, w.vintage].filter(Boolean).join(" ") + `, ${w.producer}`))];

  const update = (next: Combo[]) => setDrafts((d) => ({ ...d, [locale]: next }));
  const patch = (i: number, p: Partial<Combo>) => update(combos.map((c, k) => (k === i ? { ...c, ...p } : c)));
  const patchPair = (i: number, j: number, p: Partial<ComboPair>) =>
    patch(i, { pairs: (combos[i] as Combo).pairs.map((x, k) => (k === j ? { ...x, ...p } : x)) });
  const move = (from: number, to: number) => {
    const copy = [...combos];
    const [x] = copy.splice(from, 1);
    copy.splice(to, 0, x as Combo);
    update(copy);
  };

  async function handleSave() {
    const cleaned = combos.map((c) => ({
      title: c.title.trim(),
      description: c.description.trim(),
      price: c.price.trim(),
      pairs: c.pairs.map((p) => ({ cheese: p.cheese.trim(), wine: p.wine.trim(), note: p.note.trim() })),
    }));
    const value = JSON.stringify(cleaned);
    if (!parseCombos(value)) { toast.error("Varje kombination behöver ett namn, tre ostar och tre viner."); return; }
    if (value.length > MAX_TEXT_LENGTH) { toast.error("Kombinationerna innehåller för mycket text. Korta texterna eller ta bort en kombination."); return; }
    setBusy(true);
    try {
      await save({
        data: cleaned.length === 0
          ? { upserts: [], deletes: [{ locale, path: COMBOS_PATH }] }
          : { upserts: [{ locale, path: COMBOS_PATH, value }], deletes: [] },
      });
      await queryClient.invalidateQueries({ queryKey: siteTextsQuery.queryKey });
      setDrafts((d) => {
        const rest = { ...d };
        delete rest[locale];
        return rest;
      });
      toast.success("Kombinationerna är sparade.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kombinationerna kunde inte sparas.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl text-primary">Ost- och vinkombinationer</h2>
        <div role="group" aria-label="Språk för kombinationer" className="flex gap-2">
          {LOCALES.map((x) => (
            <Button key={x.locale} type="button" size="sm" variant={locale === x.locale ? "default" : "outline"} aria-pressed={locale === x.locale} onClick={() => setLocale(x.locale)}>
              {x.label}
            </Button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Visas längst ner på menysidan. Varje kombination har tre ostar som matchas med var sitt vin. Välj vin ur vinlistan eller skriv själv.
        Finns inga kombinationer på ett språk visas inte avsnittet där.
      </p>
      <datalist id="combo-wines">{wineNames.map((n) => <option key={n} value={n} />)}</datalist>

      <div className="mt-6 space-y-8">
        {combos.map((c, i) => (
          <fieldset key={i} className="border border-border bg-card p-5">
            <legend className="sr-only">Kombination {i + 1}</legend>
            <div className="grid gap-3 md:grid-cols-[1.2fr_2fr_6rem_auto]">
              <label className="text-sm font-medium">Namn
                <Input className="mt-1" lang={locale} value={c.title} onChange={(e) => patch(i, { title: e.target.value })} />
              </label>
              <label className="text-sm font-medium">Beskrivning (valfri)
                <Input className="mt-1" lang={locale} value={c.description} onChange={(e) => patch(i, { description: e.target.value })} />
              </label>
              <label className="text-sm font-medium">Pris (valfritt)
                <Input className="mt-1" inputMode="numeric" value={c.price} onChange={(e) => patch(i, { price: e.target.value })} />
              </label>
              <div className="flex items-end gap-1">
                <Button type="button" variant="ghost" size="icon" disabled={i === 0} aria-label="Flytta kombinationen upp" onClick={() => move(i, i - 1)}><ArrowUp aria-hidden="true" /></Button>
                <Button type="button" variant="ghost" size="icon" disabled={i === combos.length - 1} aria-label="Flytta kombinationen ner" onClick={() => move(i, i + 1)}><ArrowDown aria-hidden="true" /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Ta bort kombinationen" onClick={() => window.confirm(`Ta bort kombinationen "${c.title || i + 1}"?`) && update(combos.filter((_, k) => k !== i))}><Trash2 aria-hidden="true" /></Button>
              </div>
            </div>
            <ol className="mt-5 space-y-5 md:space-y-3">
              {c.pairs.map((p, j) => (
                <li key={j} className="grid items-center gap-2 md:grid-cols-[1.5rem_1fr_1fr_1.4fr]">
                  <span className="text-sm font-medium text-muted-foreground">{j + 1}.</span>
                  <Input aria-label={`Ost ${j + 1}`} placeholder={`Ost ${j + 1}`} lang={locale} value={p.cheese} onChange={(e) => patchPair(i, j, { cheese: e.target.value })} />
                  <Input aria-label={`Vin ${j + 1}`} placeholder={`Vin ${j + 1}`} list="combo-wines" value={p.wine} onChange={(e) => patchPair(i, j, { wine: e.target.value })} />
                  <Input aria-label={`Varför par ${j + 1} passar ihop`} placeholder="Varför de passar ihop (valfritt)" lang={locale} value={p.note} onChange={(e) => patchPair(i, j, { note: e.target.value })} />
                </li>
              ))}
            </ol>
          </fieldset>
        ))}
        {combos.length === 0 && <p className="border-y border-border py-6 text-muted-foreground">Inga kombinationer ännu.</p>}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" onClick={() => update([...combos, emptyCombo()])}><Plus aria-hidden="true" /> Ny kombination</Button>
        {locale === "en" && combos.length === 0 && swedish.length > 0 && (
          <Button type="button" variant="outline" onClick={() => update(swedish)}><Copy aria-hidden="true" /> Kopiera från svenska</Button>
        )}
        <Button type="button" onClick={handleSave} disabled={busy || !dirty}>{busy ? "Sparar …" : "Spara kombinationer"}</Button>
        {dirty && <span className="text-sm text-muted-foreground">Osparade ändringar</span>}
      </div>
    </div>
  );
}
