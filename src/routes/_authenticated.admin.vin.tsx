import { useMemo, useRef, useState, type DragEvent, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { bulkUpdateWines, deleteWine, listAdminWines, saveWine } from "@/lib/wines-admin.functions";
import { followPriceRule, suggestedBottlePrice, WINE_CATEGORIES, WINE_VINTAGES, winesToCsv, wineImagePath, wineInputSchema, type AdminWine, type BulkAction } from "@/lib/wine-admin";
import { removeWineImageFile, uploadWineImage } from "@/lib/wine-image";
import { getSupabaseConfig } from "@/integrations/supabase/config";
import { formatPrice } from "@/lib/wines";
import { mergeFormFields } from "@/lib/vingruppen";
import { SystembolagetImage } from "@/components/SystembolagetImage";
import { VingruppenPicker } from "@/components/VingruppenPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const adminWinesQuery = queryOptions({
  queryKey: ["admin-wines"],
  queryFn: () => listAdminWines(),
});

export const Route = createFileRoute("/_authenticated/admin/vin")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminWinesQuery),
  head: () => ({
    meta: [
      { title: "Hantera viner | Trosa Ost & Vin" },
      { name: "description", content: "Redigera vinlistan för Trosa Ost & Vin." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminWinesPage,
  errorComponent: ({ error, reset }) => (
    <section className="mx-auto max-w-3xl px-6 py-24" role="alert">
      <h1 className="text-3xl text-primary">Vinerna kunde inte laddas</h1>
      <p className="mt-4 text-muted-foreground">{error instanceof Error ? error.message : "Okänt fel."}</p>
      <div className="mt-6 flex gap-3">
        <Button onClick={() => reset()}>Försök igen</Button>
        <Button asChild variant="outline"><a href="/">Till startsidan</a></Button>
      </div>
    </section>
  ),
});

type FormValues = {
  producer: string; name: string; vintage: string; category: string; country: string;
  region: string; grapes: string; tasting_notes: string; food_pairing: string; tasting_notes_en: string; food_pairing_en: string; image_url: string;
  bottle_size_ml: string; bottle_price_inc_vat: string; by_the_glass: boolean;
  glass_price_inc_vat: string; glass_pour_ml: string; stock_bottles: string;
  purchase_price_ex_vat: string; supplier: string; storage_location: string; synced_with_yabie: boolean; sold_out: boolean; hidden: boolean;
};

const EMPTY: FormValues = {
  producer: "", name: "", vintage: "", category: "", country: "", region: "", grapes: "",
  tasting_notes: "", food_pairing: "", tasting_notes_en: "", food_pairing_en: "", image_url: "", bottle_size_ml: "750", bottle_price_inc_vat: "",
  by_the_glass: false, glass_price_inc_vat: "", glass_pour_ml: "", stock_bottles: "0",
  purchase_price_ex_vat: "", supplier: "", storage_location: "", synced_with_yabie: false, sold_out: false, hidden: false,
};

const str = (v: string | number | null) => (v === null ? "" : String(v));

function toForm(w: AdminWine): FormValues {
  return {
    producer: w.producer, name: w.name, vintage: str(w.vintage), category: w.category, country: w.country,
    region: str(w.region), grapes: str(w.grapes), tasting_notes: str(w.tasting_notes), food_pairing: str(w.food_pairing), tasting_notes_en: str(w.tasting_notes_en), food_pairing_en: str(w.food_pairing_en), image_url: str(w.image_url),
    bottle_size_ml: str(w.bottle_size_ml), bottle_price_inc_vat: str(w.bottle_price_inc_vat), by_the_glass: w.by_the_glass,
    glass_price_inc_vat: str(w.glass_price_inc_vat), glass_pour_ml: str(w.glass_pour_ml), stock_bottles: str(w.stock_bottles),
    purchase_price_ex_vat: str(w.purchase_price_ex_vat), supplier: str(w.supplier), storage_location: str(w.storage_location),
    synced_with_yabie: w.synced_with_yabie, sold_out: w.sold_out, hidden: w.hidden,
  };
}

const selectClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function AdminWinesPage() {
  const { data: wines } = useSuspenseQuery(adminWinesQuery);
  const queryClient = useQueryClient();
  const runSave = useServerFn(saveWine);
  const runDelete = useServerFn(deleteWine);
  const runBulk = useServerFn(bulkUpdateWines);
  // Flervalsåtgärder
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkType, setBulkType] = useState("");
  const [bulkStock, setBulkStock] = useState("0");
  const [bulkCategory, setBulkCategory] = useState<string>(WINE_CATEGORIES[0]);
  const [bulkPercent, setBulkPercent] = useState("5");
  const [bulkGlass, setBulkGlass] = useState(true);
  const [bulkText, setBulkText] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState<{ id?: string; wine?: AdminWine } | null>(null);
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  // Druvor som fyllts i automatiskt från vingruppen.se.
  const autoGrapes = useRef("");
  // Filer som laddats upp i den här dialogen men ännu inte sparats. De städas bort vid Avbryt.
  const [pendingUploads, setPendingUploads] = useState<string[]>([]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return wines.filter(
      (w) =>
        (!category || w.category === category) &&
        (!q || [w.producer, w.name, w.region, w.country, w.grapes].some((f) => f?.toLowerCase().includes(q))),
    );
  }, [wines, search, category]);

  const chosen = wines.filter((w) => selected.has(w.id));
  const allVisibleChosen = visible.length > 0 && visible.every((w) => selected.has(w.id));
  const someVisibleChosen = visible.some((w) => selected.has(w.id));
  function toggleOne(id: string, on: boolean) {
    setSelected((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });
  }
  function toggleAllVisible(on: boolean) {
    setSelected((s) => { const n = new Set(s); for (const w of visible) { if (on) n.add(w.id); else n.delete(w.id); } return n; });
  }

  function buildBulkAction(): BulkAction | string {
    switch (bulkType) {
      case "delete": return { type: "delete" };
      case "soldOutOn": return { type: "setSoldOut", value: true };
      case "soldOutOff": return { type: "setSoldOut", value: false };
      case "hide": return { type: "setHidden", value: true };
      case "show": return { type: "setHidden", value: false };
      case "yabieOn": return { type: "setYabie", value: true };
      case "yabieOff": return { type: "setYabie", value: false };
      case "setSupplier": return { type: "setSupplier", value: bulkText };
      case "setStorage": return { type: "setStorage", value: bulkText };
      case "setStock": {
        const n = Number(bulkStock);
        return Number.isInteger(n) && n >= 0 ? { type: "setStock", stock: n } : "Ange lagersaldo som ett heltal.";
      }
      case "setCategory": return { type: "setCategory", category: bulkCategory as (typeof WINE_CATEGORIES)[number] };
      case "glassOn": return { type: "glassOn" };
      case "glassOff": return { type: "glassOff" };
      case "adjustPrice": {
        const n = Number(bulkPercent.replace(",", "."));
        return Number.isFinite(n) && n >= -50 && n <= 100 && n !== 0 ? { type: "adjustPrice", percent: n, includeGlass: bulkGlass } : "Ange procent mellan -50 och 100.";
      }
      default: return "Välj en åtgärd.";
    }
  }

  async function handleBulk() {
    if (bulkType === "csv") {
      const blob = new Blob([winesToCsv(chosen)], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `viner-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
      return;
    }
    const action = buildBulkAction();
    if (typeof action === "string") { toast.error(action); return; }
    const n = chosen.length;
    const what = n === 1 ? "1 valt vin" : `${n} valda viner`;
    const question =
      action.type === "delete" ? `Ta bort ${what}? Det går inte att ångra.`
      : action.type === "adjustPrice" ? `${action.percent > 0 ? "Höj" : "Sänk"} flaskpriset${action.includeGlass ? " och glaspriset" : ""} med ${Math.abs(action.percent)} % på ${what}? Priserna avrundas till närmaste 5 kr.`
      : `Utför åtgärden på ${what}?`;
    if (!window.confirm(question)) return;
    setBusy(true);
    try {
      const result = await runBulk({ data: { ids: chosen.map((w) => w.id), action } });
      if (action.type === "delete") {
        const base = getSupabaseConfig().url;
        await Promise.all(chosen.map((w) => removeWineImageFile(wineImagePath(w.image_url, base))));
      }
      await refresh();
      setSelected(new Set());
      setBulkType("");
      toast.success(
        result.skipped > 0
          ? `${result.changed} ändrade. ${result.skipped} hoppades över eftersom glaspris saknas.`
          : `${result.changed} ${result.changed === 1 ? "vin" : "viner"} ${action.type === "delete" ? "borttaget" : "uppdaterat"}.`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Åtgärden kunde inte utföras.");
    } finally {
      setBusy(false);
    }
  }

  function openNew() {
    setValues(EMPTY);
    autoGrapes.current = "";
    setPendingUploads([]);
    setEditing({});
  }
  function openEdit(wine: AdminWine) {
    setValues(toForm(wine));
    autoGrapes.current = "";
    setPendingUploads([]);
    setEditing({ id: wine.id, wine });
  }
  function closeDialog() {
    // Ej sparade uppladdningar tas bort så att lagringen inte fylls med oanvända bilder.
    void Promise.all(pendingUploads.map((path) => removeWineImageFile(path)));
    setPendingUploads([]);
    setEditing(null);
  }
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    if (uploading || busy) return;
    const file = Array.from(event.dataTransfer.files ?? []).find((f) => f.type.startsWith("image/")) ?? event.dataTransfer.files?.[0];
    if (!file) {
      toast.error("Det där var ingen bildfil. Dra en JPG-, PNG- eller WebP-fil från din dator (inte en bild från en webbsida), eller använd knappen Välj bild.");
      return;
    }
    void handleImageChosen(file);
  }
  async function handleImageChosen(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const { url, path } = await uploadWineImage(file);
      setPendingUploads((p) => [...p, path]);
      set("image_url", url);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Bilden kunde inte laddas upp.");
    } finally {
      setUploading(false);
    }
  }
  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  // Nya viner, och viner som sparats utan pris, får flaskpris enligt prisregeln. Övriga viners pris ändras bara på begäran.
  const followsRule = !editing?.wine || Number(editing.wine.bottle_price_inc_vat) === 0;
  function updatePurchase(change: (v: FormValues) => FormValues) {
    setValues((v) => (followsRule ? followPriceRule(v, change(v)) : change(v)));
  }
  const rulePrice = values.purchase_price_ex_vat.trim() ? suggestedBottlePrice(Number(values.purchase_price_ex_vat.replace(",", "."))) : null;

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-wines"] }),
      queryClient.invalidateQueries({ queryKey: ["wines"] }),
    ]);
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    const parsed = wineInputSchema.safeParse(values);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Kontrollera uppgifterna.");
      return;
    }
    setBusy(true);
    try {
      await runSave({ data: { id: editing?.id, wine: parsed.data } });
      // Städa: den gamla bilden om den bytts ut eller tagits bort, och uppladdningar som inte används.
      const baseUrl = getSupabaseConfig().url;
      const keep = wineImagePath(parsed.data.image_url, baseUrl);
      const oldPath = wineImagePath(editing?.wine?.image_url ?? null, baseUrl);
      const toRemove = pendingUploads.filter((p) => p !== keep);
      if (oldPath && oldPath !== keep) toRemove.push(oldPath);
      await Promise.all(toRemove.map((path) => removeWineImageFile(path)));
      setPendingUploads([]);
      await refresh();
      setEditing(null);
      toast.success(editing?.id ? "Vinet är uppdaterat." : "Vinet är tillagt.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Vinet kunde inte sparas.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(wine: AdminWine) {
    if (!window.confirm(`Ta bort ${wine.producer} – ${wine.name}${wine.vintage ? ` ${wine.vintage}` : ""}?`)) return;
    setBusy(true);
    try {
      await runDelete({ data: { id: wine.id } });
      await removeWineImageFile(wineImagePath(wine.image_url, getSupabaseConfig().url));
      await Promise.all(pendingUploads.map((path) => removeWineImageFile(path)));
      setPendingUploads([]);
      await refresh();
      setEditing(null);
      toast.success("Vinet har tagits bort.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Vinet kunde inte tas bort.");
    } finally {
      setBusy(false);
    }
  }

  const field = (id: string, label: string, input: React.ReactNode, hint?: React.ReactNode) => (
    <div>
      <label className="mb-1.5 block text-sm font-medium" htmlFor={id}>{label}</label>
      {input}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
  const text = (key: keyof FormValues & string, label: string, extra: { required?: boolean; inputMode?: "decimal" | "numeric"; hint?: React.ReactNode } = {}) =>
    field(
      `w-${key}`,
      label + (extra.required ? " *" : ""),
      <Input id={`w-${key}`} value={values[key] as string} inputMode={extra.inputMode}
        onChange={(e) => (key === "purchase_price_ex_vat" ? updatePurchase((v) => ({ ...v, purchase_price_ex_vat: e.target.value })) : set(key, e.target.value as never))} />,
      extra.hint,
    );

  const wine = editing?.wine;

  return (
    <section className="mx-auto max-w-6xl px-6 py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-8">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-muted-foreground">Administration</p>
          <h1 className="mt-2 text-4xl text-primary md:text-5xl">Hantera viner</h1>
          <nav className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Link to="/admin/provningar" className="text-muted-foreground underline underline-offset-2">Provningar och bokningar</Link>
            <Link to="/admin/bord" className="text-muted-foreground underline underline-offset-2">Bordsbokningar</Link>
            <Link to="/vinlista" className="text-muted-foreground underline underline-offset-2">Visa vinlistan</Link>
            <Link to="/admin/vinlista-pdf" className="text-muted-foreground underline underline-offset-2">Skriv ut vinlistan</Link>
          </nav>
        </div>
        <Button type="button" onClick={openNew}><Plus aria-hidden="true" /> Nytt vin</Button>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Input className="max-w-xs" placeholder="Sök producent, namn, region …" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Sök viner" />
        <select className={`${selectClass} max-w-[14rem]`} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filtrera på kategori">
          <option value="">Alla kategorier</option>
          {WINE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <p className="self-center text-sm text-muted-foreground">{visible.length} av {wines.length} viner</p>
      </div>

      {selected.size > 0 && (
        <div role="region" aria-label="Åtgärder för valda viner" className="sticky top-0 z-20 mt-6 flex flex-wrap items-center gap-3 border border-primary/40 bg-card p-3 shadow-sm">
          <p className="text-sm font-medium">{selected.size} {selected.size === 1 ? "vin valt" : "viner valda"}</p>
          <select className={`${selectClass} max-w-[16rem]`} value={bulkType} onChange={(e) => setBulkType(e.target.value)} aria-label="Välj åtgärd">
            <option value="">Välj åtgärd …</option>
            <option value="soldOutOn">Markera som slutsåld (visas överstruken)</option>
            <option value="soldOutOff">Ta bort slutsåld-markering</option>
            <option value="hide">Dölj från vinlistan</option>
            <option value="show">Visa i vinlistan</option>
            <option value="setStock">Sätt lagersaldo …</option>
            <option value="adjustPrice">Höj/sänk priser med procent …</option>
            <option value="setCategory">Byt kategori …</option>
            <option value="setSupplier">Sätt leverantör …</option>
            <option value="setStorage">Sätt lagerplats …</option>
            <option value="yabieOn">Markera som synkad med Yabie</option>
            <option value="yabieOff">Ta bort Yabie-markering</option>
            <option value="glassOn">Sätt på glas</option>
            <option value="glassOff">Ta bort från glas</option>
            <option value="csv">Exportera till Excel (CSV)</option>
            <option value="delete">Radera …</option>
          </select>
          {bulkType === "setStock" && <Input className="w-24" inputMode="numeric" aria-label="Lagersaldo" value={bulkStock} onChange={(e) => setBulkStock(e.target.value)} />}
          {(bulkType === "setSupplier" || bulkType === "setStorage") && (
            <Input className="w-56" aria-label="Nytt värde (tomt rensar fältet)" placeholder="Nytt värde (tomt rensar)" value={bulkText} onChange={(e) => setBulkText(e.target.value)} />
          )}
          {bulkType === "setCategory" && (
            <select className={`${selectClass} max-w-[12rem]`} value={bulkCategory} onChange={(e) => setBulkCategory(e.target.value)} aria-label="Ny kategori">
              {WINE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          {bulkType === "adjustPrice" && (
            <>
              <Input className="w-24" inputMode="decimal" aria-label="Procent (minus för att sänka)" value={bulkPercent} onChange={(e) => setBulkPercent(e.target.value)} />
              <span className="text-sm">%</span>
              <label className="flex items-center gap-2 text-sm"><Checkbox checked={bulkGlass} onCheckedChange={(v) => setBulkGlass(v === true)} /> Även glaspris</label>
            </>
          )}
          <Button type="button" variant={bulkType === "delete" ? "destructive" : "default"} disabled={busy || !bulkType} onClick={handleBulk}>
            {bulkType === "delete" ? <Trash2 aria-hidden="true" /> : null}{busy ? "Arbetar …" : "Utför"}
          </Button>
          <Button type="button" variant="ghost" onClick={() => { setSelected(new Set()); setBulkType(""); }}>Avmarkera</Button>
        </div>
      )}

      {visible.length === 0 ? (
        <p className="mt-6 border-y border-border py-8 text-muted-foreground">Inga viner matchar.</p>
      ) : (
        <div className="mt-6 overflow-x-auto border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="w-10 p-3">
                  <Checkbox
                    aria-label="Markera alla viner i listan"
                    checked={allVisibleChosen ? true : someVisibleChosen ? "indeterminate" : false}
                    onCheckedChange={(v) => toggleAllVisible(v === true)}
                  />
                </th>
                <th className="p-3">Vin</th><th className="p-3">Kategori</th><th className="p-3 text-right">Pris</th>
                <th className="p-3 text-right">Lager</th><th className="p-3"><span className="sr-only">Åtgärder</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map((w) => (
                <tr key={w.id} className={selected.has(w.id) ? "bg-primary/5" : undefined}>
                  <td className="w-10 p-3">
                    <Checkbox
                      aria-label={`Markera ${w.producer} – ${w.name}`}
                      checked={selected.has(w.id)}
                      onCheckedChange={(v) => toggleOne(w.id, v === true)}
                    />
                  </td>
                  <td className="p-3">
                    <p className="font-medium">
                      {w.producer} – {w.name}{w.vintage ? ` ${w.vintage}` : ""}
                      {w.sold_out && <span className="ml-2 rounded-full border border-primary px-2 py-0.5 align-middle text-[10px] uppercase tracking-wider text-primary">Slutsåld</span>}
                      {w.hidden && <span className="ml-2 rounded-full bg-muted px-2 py-0.5 align-middle text-[10px] uppercase tracking-wider text-muted-foreground">Dold</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">{[w.region, w.country].filter(Boolean).join(", ")}</p>
                  </td>
                  <td className="p-3">{w.category}</td>
                  <td className="p-3 text-right whitespace-nowrap">
                    {formatPrice(w.bottle_price_inc_vat)} kr
                    {w.by_the_glass && w.glass_price_inc_vat !== null && <span className="block text-xs text-muted-foreground">glas {formatPrice(w.glass_price_inc_vat)} kr</span>}
                  </td>
                  <td className="p-3 text-right">{w.stock_bottles}</td>
                  <td className="p-3 text-right">
                    <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(w)}><Pencil aria-hidden="true" /> Redigera</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent
          className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { if (!(e.target as HTMLElement).closest("[data-dropzone]")) { e.preventDefault(); handleDrop(e as unknown as DragEvent<HTMLDivElement>); } }}
        >
          <DialogHeader>
            <DialogTitle>{editing?.id ? "Redigera vin" : "Nytt vin"}</DialogTitle>
            <DialogDescription>Fält med * är obligatoriska. Ändringar syns direkt i vinlistan.</DialogDescription>
          </DialogHeader>
          <form className="space-y-5" onSubmit={handleSave}>
            <VingruppenPicker
              key={editing?.id ?? "new"}
              disabled={uploading || busy}
              onPick={(row) => {
                // Byter man vin i ett nytt formulär ska det förra vinets druvor inte följa med.
                const previous = autoGrapes.current;
                autoGrapes.current = "";
                updatePurchase((v) => ({ ...mergeFormFields(v, row, !editing?.id), grapes: previous && v.grapes === previous ? "" : v.grapes }));
              }}
              onGrapes={(grapes) => {
                autoGrapes.current = grapes;
                setValues((v) => (v.grapes.trim() ? v : { ...v, grapes }));
              }}
              onImage={handleImageChosen}
              onError={(message) => toast.error(message)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {text("producer", "Producent", { required: true })}
              {text("name", "Namn", { required: true })}
              {field("w-vintage", "Årgång",
                <select id="w-vintage" className={selectClass} value={values.vintage} onChange={(e) => set("vintage", e.target.value)}>
                  <option value="">–</option>
                  {WINE_VINTAGES.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>)}
              {field("w-category", "Kategori *",
                <select id="w-category" className={selectClass} value={values.category} onChange={(e) => set("category", e.target.value)} required>
                  <option value="">Välj …</option>
                  {WINE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>)}
              {text("country", "Land", { required: true })}
              {text("region", "Region")}
            </div>
            {text("grapes", "Druvor")}
            {field("w-tasting_notes", "Smaknoter", <Textarea id="w-tasting_notes" rows={3} value={values.tasting_notes} onChange={(e) => set("tasting_notes", e.target.value)} />)}
            {field("w-food_pairing", "Passar till", <Textarea id="w-food_pairing" rows={2} value={values.food_pairing} onChange={(e) => set("food_pairing", e.target.value)} />)}
            {field("w-tasting_notes_en", "Smaknoter (engelska, valfritt)", <Textarea id="w-tasting_notes_en" rows={3} value={values.tasting_notes_en} onChange={(e) => set("tasting_notes_en", e.target.value)} />)}
            {field("w-food_pairing_en", "Passar till (engelska, valfritt)", <Textarea id="w-food_pairing_en" rows={2} value={values.food_pairing_en} onChange={(e) => set("food_pairing_en", e.target.value)} />)}

            <div>
              <p className="mb-1.5 text-sm font-medium">Bild på flaskan</p>
              <div
                data-dropzone
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false); }}
                onDrop={handleDrop}
                className={`flex flex-wrap items-center gap-5 rounded-md border-2 border-dashed p-4 transition-colors ${dragOver ? "border-primary bg-primary/10" : "border-border bg-background"}`}
              >
                {values.image_url ? (
                  <img src={values.image_url} alt="Förhandsvisning av flaskan" className="h-32 w-24 rounded border border-border bg-card object-contain" />
                ) : (
                  <div className="flex h-32 w-24 items-center justify-center rounded border border-border bg-card text-muted-foreground">
                    <ImagePlus aria-hidden="true" className="size-8" />
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-3">
                  <p className="text-sm">
                    {uploading ? "Laddar upp …" : dragOver ? "Släpp bilden här" : "Dra och släpp en bild hit, eller"}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" disabled={uploading || busy} onClick={() => fileInput.current?.click()}>
                      <ImagePlus aria-hidden="true" /> {values.image_url ? "Byt bild" : "Välj bild"}
                    </Button>
                    {values.image_url && (
                      <Button type="button" variant="outline" disabled={uploading || busy} onClick={() => set("image_url", "")}>
                        <Trash2 aria-hidden="true" /> Ta bort bild
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">JPG, PNG eller WebP. Bilden förminskas automatiskt.</p>
                  <input
                    ref={fileInput}
                    id="w-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    tabIndex={-1}
                    onChange={(e) => { void handleImageChosen(e.target.files?.[0]); e.target.value = ""; }}
                  />
                </div>
              </div>
              <SystembolagetImage
                wine={`${values.producer} ${values.name}`}
                disabled={uploading || busy}
                onImage={handleImageChosen}
              />
            </div>

            <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
              {text("bottle_price_inc_vat", "Pris per flaska inkl. moms (kr)", {
                required: true, inputMode: "decimal",
                hint: rulePrice === null ? undefined : Number(values.bottle_price_inc_vat.replace(",", ".")) === rulePrice ? "Uträknat från inköpspriset. Du kan ändra det." : (
                  <>Enligt prisregeln: {formatPrice(rulePrice)} kr. <button type="button" className="underline underline-offset-2" onClick={() => set("bottle_price_inc_vat", String(rulePrice))}>Använd</button></>
                ),
              })}
              {text("bottle_size_ml", "Flaskstorlek (ml)", { required: true, inputMode: "numeric" })}
              {text("stock_bottles", "Lagersaldo (flaskor)", { required: true, inputMode: "numeric" })}
              {text("purchase_price_ex_vat", "Inköpspris exkl. moms (kr)", { inputMode: "decimal" })}
              {text("supplier", "Leverantör")}
              {text("storage_location", "Lagerplats")}
            </div>

            <div className="space-y-4 border-t border-border pt-5">
              <label className="flex items-center gap-3 text-sm font-medium">
                <Checkbox checked={values.by_the_glass} onCheckedChange={(c) => set("by_the_glass", c === true)} />
                Serveras per glas
              </label>
              {values.by_the_glass && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {text("glass_price_inc_vat", "Glaspris inkl. moms (kr) *", { inputMode: "decimal" })}
                  {text("glass_pour_ml", "Glasvolym (ml)", { inputMode: "numeric" })}
                </div>
              )}
              <label className="flex items-center gap-3 text-sm font-medium">
                <Checkbox checked={values.sold_out} onCheckedChange={(c) => set("sold_out", c === true)} />
                Slutsåld (visas överstruket med märket ”Slutsåld” i vinlistan)
              </label>
              <label className="flex items-center gap-3 text-sm font-medium">
                <Checkbox checked={values.hidden} onCheckedChange={(c) => set("hidden", c === true)} />
                Dölj från vinlistan
              </label>
              <label className="flex items-center gap-3 text-sm font-medium">
                <Checkbox checked={values.synced_with_yabie} onCheckedChange={(c) => set("synced_with_yabie", c === true)} />
                Synkad med Yabie
              </label>
            </div>

            {wine && (
              <dl className="grid gap-2 border-t border-border pt-5 text-sm text-muted-foreground sm:grid-cols-3">
                <div><dt className="text-xs uppercase tracking-wider">Marginal</dt><dd>{wine.bottle_margin_pct === null ? "–" : `${wine.bottle_margin_pct} %`}</dd></div>
                <div><dt className="text-xs uppercase tracking-wider">Utpris inkl. moms</dt><dd>{wine.utpris_flaska_inkl_moms === null ? "–" : `${formatPrice(wine.utpris_flaska_inkl_moms)} kr`}</dd></div>
                <div><dt className="text-xs uppercase tracking-wider">Artikelnamn Yabie</dt><dd>{wine.yabie_article_name ?? "–"}</dd></div>
                <p className="text-xs sm:col-span-3">Beräknas automatiskt och kan inte ändras här.</p>
              </dl>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
              <div className="flex gap-3">
                <Button type="submit" disabled={busy || uploading}>{busy ? "Sparar …" : "Spara"}</Button>
                <Button type="button" variant="outline" disabled={busy} onClick={closeDialog}>Avbryt</Button>
              </div>
              {wine && (
                <Button type="button" variant="ghost" disabled={busy} onClick={() => handleDelete(wine)}>
                  <Trash2 aria-hidden="true" /> Ta bort vin
                </Button>
              )}
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
