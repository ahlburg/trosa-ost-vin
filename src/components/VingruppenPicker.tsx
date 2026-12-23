import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  downloadVingruppenImage,
  findVingruppenImages,
  searchVingruppen,
} from "@/lib/vingruppen.functions";
import { searchTerms, type VingruppenImage, type VingruppenRow } from "@/lib/vingruppen";
import { formatPrice } from "@/lib/wines";

type Props = {
  initialQuery?: string;
  disabled: boolean;
  onPick: (row: VingruppenRow) => void;
  /** Laddar upp bilden på samma sätt som en egen fil. */
  onImage: (file: File) => Promise<void>;
  onError: (message: string) => void;
};

const message = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

/** Sök i Vingruppens prislista, fyll i vinformuläret och hämta produktbild från vingruppen.se. */
export function VingruppenPicker({ initialQuery = "", disabled, onPick, onImage, onError }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [settled, setSettled] = useState(initialQuery);
  const [picked, setPicked] = useState<VingruppenRow | null>(null);
  const [fetching, setFetching] = useState<string | null>(null);
  const runSearch = useServerFn(searchVingruppen);
  const runImages = useServerFn(findVingruppenImages);
  const runDownload = useServerFn(downloadVingruppenImage);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const searchable =
    settled.length >= 2 && settled.length <= 100 && searchTerms(settled).length > 0;
  const hits = useQuery({
    queryKey: ["vingruppen", "search", settled],
    queryFn: () => runSearch({ data: { query: settled } }),
    enabled: searchable && !picked,
    staleTime: 5 * 60_000,
  });
  const images = useQuery({
    queryKey: ["vingruppen", "images", picked?.id],
    queryFn: () => runImages({ data: { id: picked!.id } }),
    enabled: picked !== null,
    staleTime: 5 * 60_000,
    retry: false,
  });

  async function pickImage(image: VingruppenImage) {
    setFetching(image.imageUrl);
    try {
      const { base64, type } = await runDownload({ data: { url: image.imageUrl } });
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      await onImage(new File([bytes], "vingruppen", { type }));
    } catch (error) {
      onError(message(error, "Bilden kunde inte hämtas."));
    } finally {
      setFetching(null);
    }
  }

  const describe = (row: VingruppenRow) =>
    [
      row.volym_ml && `${row.antal_flaskor > 1 ? `${row.antal_flaskor} x ` : ""}${row.volym_ml} ml`,
      row.forpackning,
      row.region,
      row.land,
      row.art_nr && `art.nr ${row.art_nr}`,
    ]
      .filter(Boolean)
      .join(", ");
  const title = (row: VingruppenRow) =>
    `${row.producent} – ${row.namn}${row.argang ? ` ${row.argang}` : row.utan_argang ? " NV" : ""}`;
  const price = (row: VingruppenRow) =>
    row.pris_exkl_moms === null
      ? "pris saknas"
      : `${formatPrice(row.pris_exkl_moms)} kr exkl. moms`;

  return (
    <div className="space-y-3 rounded-md border border-border bg-card p-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium" htmlFor="vg-search">
          Hämta från Vingruppens prislista
        </label>
        <Input
          id="vg-search"
          type="search"
          autoComplete="off"
          placeholder="Sök namn, producent, region eller artikelnummer …"
          value={query}
          // Enter i sökrutan ska inte spara vinet.
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setPicked(null);
          }}
        />
      </div>

      {!picked && searchable && (
        <div aria-live="polite">
          {hits.isLoading && <p className="text-sm text-muted-foreground">Söker …</p>}
          {hits.isError && (
            <p className="text-sm text-destructive">
              {message(hits.error, "Prislistan kunde inte hämtas.")}
            </p>
          )}
          {hits.data?.rows.length === 0 && (
            <p className="text-sm text-muted-foreground">Inget vin i prislistan matchar.</p>
          )}
          {hits.data && hits.data.rows.length > 0 && (
            <ul className="max-h-64 divide-y divide-border overflow-y-auto border border-border bg-background">
              {hits.data.rows.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setPicked(row);
                      onPick(row);
                    }}
                    className="flex w-full flex-wrap items-baseline justify-between gap-x-4 px-3 py-2 text-left text-sm hover:bg-primary/5 focus-visible:bg-primary/10 focus-visible:outline-none"
                  >
                    <span className="min-w-0 font-medium">{title(row)}</span>
                    <span className="whitespace-nowrap">{price(row)}</span>
                    <span className="w-full text-xs text-muted-foreground">{describe(row)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {hits.data?.more && (
            <p className="mt-1 text-xs text-muted-foreground">
              Fler viner matchar. Skriv fler ord för att begränsa sökningen.
            </p>
          )}
        </div>
      )}

      {picked && (
        <div className="space-y-3 text-sm" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              <span className="font-medium">{title(picked)}</span>
              <span className="block text-xs text-muted-foreground">
                {describe(picked)}, {price(picked)}
              </span>
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => setPicked(null)}>
              Välj ett annat
            </Button>
          </div>
          {images.isLoading && (
            <p className="text-muted-foreground">Letar efter bild på vingruppen.se …</p>
          )}
          {images.isError && (
            <p className="text-destructive">
              {message(images.error, "Bilden kunde inte sökas.")}{" "}
              <button
                type="button"
                className="underline underline-offset-2"
                onClick={() => void images.refetch()}
              >
                Försök igen
              </button>
            </p>
          )}
          {images.data?.length === 0 && (
            <p className="text-muted-foreground">
              Ingen bild hittades på vingruppen.se. Ladda upp en egen längre ner.
            </p>
          )}
          {images.data && images.data.length > 0 && (
            <>
              {!images.data[0]!.sameArticle && (
                <p className="text-muted-foreground">
                  Artikelnumret gav ingen träff. Bilderna kommer från en sökning på namnet, så
                  kontrollera att det är rätt vin.
                </p>
              )}
              <ul className="flex flex-wrap gap-3">
                {images.data.map((image) => (
                  <li key={image.imageUrl} className="w-32 space-y-1.5">
                    <img
                      src={image.thumbUrl}
                      alt={image.title}
                      referrerPolicy="no-referrer"
                      className="h-32 w-full rounded border border-border bg-white object-contain"
                    />
                    <a
                      href={image.pageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-xs underline underline-offset-2"
                    >
                      {image.title}
                    </a>
                    <p className="text-xs text-muted-foreground">{image.details}</p>
                    <Button
                      type="button"
                      size="sm"
                      className="w-full"
                      disabled={disabled || fetching !== null}
                      onClick={() => void pickImage(image)}
                    >
                      {fetching === image.imageUrl ? "Hämtar …" : "Använd bild"}
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
