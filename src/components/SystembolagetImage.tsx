import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImageDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { systembolagetSearchUrl } from "@/lib/systembolaget";
import { fetchSystembolagetImage } from "@/lib/systembolaget.functions";
import { base64ToFile } from "@/lib/wine-image";

type Props = {
  /** Producent och namn, för sökningen på systembolaget.se. */
  wine: string;
  disabled: boolean;
  /** Laddar upp bilden på samma sätt som en egen fil. */
  onImage: (file: File) => Promise<void>;
};

/** Visa produktbilden från systembolaget.se och välj om den ska användas. */
export function SystembolagetImage({ wine, disabled, onImage }: Props) {
  const [open, setOpen] = useState(false);
  const [product, setProduct] = useState("");
  const runFetch = useServerFn(fetchSystembolagetImage);
  const image = useMutation({
    mutationFn: (value: string) => runFetch({ data: { product: value } }),
  });
  const canFetch = !disabled && !image.isPending && product.trim() !== "";

  function close() {
    setOpen(false);
    setProduct("");
    image.reset();
  }

  if (!open)
    return (
      <Button
        type="button"
        variant="outline"
        className="mt-3"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <ImageDown aria-hidden="true" /> Hämta från systembolaget.se
      </Button>
    );

  return (
    <div className="mt-3 space-y-3 rounded-md border border-border bg-card p-4 text-sm">
      <div>
        <label className="mb-1.5 block font-medium" htmlFor="sb-product">
          Artikelnummer eller länk från systembolaget.se
        </label>
        <div className="flex flex-wrap gap-2">
          <Input
            id="sb-product"
            autoComplete="off"
            autoFocus
            maxLength={500}
            className="min-w-0 flex-1 basis-48"
            placeholder="Till exempel 230501"
            value={product}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              // Enter ska visa bilden, inte spara vinet.
              e.preventDefault();
              if (canFetch) image.mutate(product);
            }}
            onChange={(e) => {
              setProduct(e.target.value);
              image.reset();
            }}
          />
          <Button type="button" disabled={!canFetch} onClick={() => image.mutate(product)}>
            {image.isPending ? "Hämtar …" : "Visa bild"}
          </Button>
          <Button type="button" variant="ghost" onClick={close}>
            Stäng
          </Button>
        </div>
        <a
          href={systembolagetSearchUrl(wine)}
          target="_blank"
          rel="noreferrer"
          className="mt-1.5 inline-block text-xs underline underline-offset-2"
        >
          Sök upp vinet på systembolaget.se (öppnas i ny flik)
        </a>
      </div>
      <div aria-live="polite">
        {image.isError && (
          <p className="text-destructive">{image.error.message || "Bilden kunde inte hämtas."}</p>
        )}
        {image.data && (
          <div className="flex flex-wrap items-center gap-4">
            <img
              src={`data:${image.data.type};base64,${image.data.base64}`}
              alt={image.data.title || "Bild från systembolaget.se"}
              className="h-48 w-36 rounded border border-border bg-white object-contain"
            />
            <div className="min-w-0 flex-1 basis-40 space-y-3">
              <a
                href={image.data.pageUrl}
                target="_blank"
                rel="noreferrer"
                className="block font-medium underline underline-offset-2"
              >
                {image.data.title || "Visa vinet på systembolaget.se"}
              </a>
              <p className="text-xs text-muted-foreground">
                Kontrollera att det är rätt vin och årgång.
              </p>
              <Button
                type="button"
                disabled={disabled}
                onClick={() => {
                  const { base64, type } = image.data;
                  void onImage(base64ToFile(base64, type, "systembolaget"));
                }}
              >
                Använd bilden
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
