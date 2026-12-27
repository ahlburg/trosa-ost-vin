import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, ExternalLink, FileText } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { dictionaries } from "@/lib/i18n";
import { applyOverrides } from "@/lib/site-texts";
import { siteTextsQuery } from "@/lib/site-texts-query";
import { WINE_PDF_DESIGNS, pdfFileName, winesForPdf, type WinePdfDesign, type WinePdfLocale } from "@/lib/wine-pdf/options";
import { winesQuery } from "@/pages/WinesPage";

export const Route = createFileRoute("/_authenticated/admin/vinlista-pdf")({
  head: () => ({
    meta: [
      { title: "Skriv ut vinlistan | Trosa Ost & Vin" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: WineListPdfPage,
});

function WineListPdfPage() {
  const queryClient = useQueryClient();
  const { data, isPending } = useQuery(winesQuery);
  const { data: texts = [] } = useQuery(siteTextsQuery);
  const [design, setDesign] = useState<WinePdfDesign>("klassisk");
  const [locale, setLocale] = useState<WinePdfLocale>("sv");
  const [glassOnly, setGlassOnly] = useState(false);
  const [includeSoldOut, setIncludeSoldOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);

  // Ändrade val gör den skapade filen inaktuell.
  useEffect(() => setFile(null), [design, locale, glassOnly, includeSoldOut]);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);

  const opts = { design, locale, glassOnly, includeSoldOut };
  const count = winesForPdf(data?.wines ?? [], opts).reduce((n, s) => n + s.wines.length, 0);

  async function create() {
    // PDF-motorn ska aldrig följa med i serverbygget.
    if (import.meta.env.SSR) return;
    setBusy(true);
    try {
      const fresh = await queryClient.fetchQuery({ ...winesQuery, staleTime: 0 });
      if (fresh.failed) throw new Error("Vinlistan kunde inte hämtas. Försök igen.");
      if (winesForPdf(fresh.wines, opts).length === 0) throw new Error("Inga viner matchar valen.");
      const { createWinePdf } = await import("@/lib/wine-pdf/document");
      const t = applyOverrides(dictionaries[locale], locale, texts);
      const blob = await createWinePdf(fresh.wines, t, opts, window.location.origin);
      setFile({ url: URL.createObjectURL(blob), name: pdfFileName(opts) });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "PDF-filen kunde inte skapas.");
    } finally {
      setBusy(false);
    }
  }

  const check = "size-4 accent-[var(--primary)]";
  return (
    <section className="mx-auto max-w-5xl px-6 py-12 md:py-16">
      <div className="border-b border-border pb-8">
        <p className="text-sm uppercase tracking-[0.25em] text-muted-foreground">Administration</p>
        <h1 className="mt-2 text-4xl text-primary md:text-5xl">Skriv ut vinlistan</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Välj utseende och skapa en PDF av vinlistan som den ser ut just nu. Dolda viner kommer aldrig med.
        </p>
        <nav className="mt-3 text-sm">
          <Link to="/admin/vin" className="text-muted-foreground underline underline-offset-2">Hantera viner</Link>
        </nav>
      </div>

      <fieldset className="mt-8" disabled={busy}>
        <legend className="text-2xl font-display text-primary">Utseende</legend>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          {WINE_PDF_DESIGNS.map((d) => (
            <label key={d.id} className="flex cursor-pointer flex-col border border-border bg-card p-4 has-[:checked]:border-primary has-[:checked]:ring-1 has-[:checked]:ring-primary has-[:focus-visible]:ring-2">
              <span className="flex h-64 items-center justify-center bg-muted p-3">
                <img src={`/images/vinlista-mallar/${d.id}.webp`} alt="" className="max-h-full w-auto border border-border" />
              </span>
              <span className="mt-4 flex items-center gap-2 font-medium">
                <input type="radio" name="design" className={check} checked={design === d.id} onChange={() => setDesign(d.id)} />
                {d.name} ({d.paper})
              </span>
              <span className="mt-1 text-sm text-muted-foreground">{d.text}</span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Bilderna visar påhittade exempelviner.</p>

        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4 text-sm">
          <label className="flex items-center gap-2">
            <span className="font-medium">Språk</span>
            <select value={locale} onChange={(e) => setLocale(e.target.value as WinePdfLocale)} className="h-9 rounded-md border border-input bg-background px-3">
              <option value="sv">Svenska</option>
              <option value="en">Engelska</option>
            </select>
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" className={check} checked={glassOnly} onChange={(e) => setGlassOnly(e.target.checked)} />
            Bara viner på glas
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" className={check} checked={includeSoldOut} onChange={(e) => setIncludeSoldOut(e.target.checked)} />
            Ta med slutsålda viner
          </label>
        </div>
      </fieldset>

      <div className="mt-8 border-t border-border pt-8" aria-live="polite">
        <p className="text-muted-foreground">
          {isPending ? "Hämtar vinlistan …" : data?.failed ? "Vinlistan kunde inte hämtas just nu." : `${count} ${count === 1 ? "vin" : "viner"} kommer med.`}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {!file ? (
            <Button type="button" size="lg" onClick={create} disabled={busy || isPending || count === 0}>
              <FileText aria-hidden="true" /> {busy ? "Skapar PDF …" : "Skapa PDF"}
            </Button>
          ) : (
            <>
              <Button asChild size="lg"><a href={file.url} download={file.name}><Download aria-hidden="true" /> Ladda ner</a></Button>
              <Button asChild size="lg" variant="outline"><a href={file.url} target="_blank" rel="noopener"><ExternalLink aria-hidden="true" /> Öppna och skriv ut</a></Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
