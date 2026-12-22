import { useRef, useState, type DragEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";

import { EMOJI_SUGGESTIONS, MAX_TASTING_EMOJIS, MAX_TASTING_IMAGES } from "@/lib/tasting-media";
import { uploadWineImage } from "@/lib/wine-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const TASTING_IMAGE_FOLDER = "provningar";

type Props = {
  emoji: string;
  images: string[];
  disabled?: boolean;
  onEmojiChange: (value: string) => void;
  onImagesChange: (urls: string[]) => void;
  // Anropas för varje fil som laddas upp, så att ej sparade filer kan städas bort.
  onUploaded?: (url: string) => void;
  idPrefix: string;
};

export function TastingMediaFields({ emoji, images, disabled, onEmojiChange, onImagesChange, onUploaded, idPrefix }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  async function addFiles(files: FileList | File[] | null | undefined) {
    const list = Array.from(files ?? []);
    if (list.length === 0) return;
    const room = MAX_TASTING_IMAGES - images.length;
    if (room <= 0) { toast.error(`Högst ${MAX_TASTING_IMAGES} bilder per provning.`); return; }
    setUploading(true);
    const added: string[] = [];
    try {
      for (const file of list.slice(0, room)) {
        const { url } = await uploadWineImage(file, TASTING_IMAGE_FOLDER);
        added.push(url);
        onUploaded?.(url);
      }
      if (list.length > room) toast.message(`Bara ${room} bilder fick plats, högst ${MAX_TASTING_IMAGES} per provning.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Bilden kunde inte laddas upp.");
    } finally {
      if (added.length) onImagesChange([...images, ...added]);
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function move(index: number, dir: -1 | 1) {
    const next = [...images];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    onImagesChange(next);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    if (!disabled && !uploading) void addFiles(event.dataTransfer.files);
  }

  return (
    <div className="space-y-5">
      <div>
        <label className="mb-2 block text-sm font-medium" htmlFor={`${idPrefix}-emoji`}>Ikon / emoji (valfritt, högst {MAX_TASTING_EMOJIS})</label>
        <div className="flex flex-wrap items-center gap-2">
          <Input id={`${idPrefix}-emoji`} className="w-32 text-xl" value={emoji} onChange={(e) => onEmojiChange(e.target.value)} placeholder="🍷🧀" disabled={disabled} />
          {emoji && <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={() => onEmojiChange("")}>Rensa</Button>}
        </div>
        <div className="mt-2 flex flex-wrap gap-1" aria-label="Förslag på ikoner">
          {EMOJI_SUGGESTIONS.map((e) => (
            <button
              key={e}
              type="button"
              disabled={disabled}
              onClick={() => onEmojiChange(`${emoji}${e}`)}
              className="rounded border border-border px-2 py-1 text-xl hover:bg-secondary disabled:opacity-50"
              aria-label={`Lägg till ${e}`}
            >
              {e}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Bilder (valfritt, högst {MAX_TASTING_IMAGES})</p>
        {images.length > 0 && (
          <ul className="mb-3 grid grid-cols-3 gap-3">
            {images.map((url, i) => (
              <li key={url} className="relative">
                <img src={url} alt="" className="aspect-[4/3] w-full rounded object-cover" />
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onImagesChange(images.filter((u) => u !== url))}
                  className="absolute right-1 top-1 rounded-full bg-background/90 p-1 shadow hover:bg-background"
                  aria-label={`Ta bort bild ${i + 1}`}
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
                {images.length > 1 && (
                  <div className="mt-1 flex justify-between text-xs">
                    <button type="button" className="underline disabled:opacity-30" disabled={disabled || i === 0} onClick={() => move(i, -1)}>← Tidigare</button>
                    <button type="button" className="underline disabled:opacity-30" disabled={disabled || i === images.length - 1} onClick={() => move(i, 1)}>Senare →</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center gap-2 border border-dashed p-4 text-center text-sm text-muted-foreground ${dragOver ? "border-primary bg-secondary" : "border-border"}`}
        >
          <ImagePlus aria-hidden="true" />
          <p>{uploading ? "Laddar upp …" : "Dra hit en eller flera bilder, eller"}</p>
          <Button type="button" variant="outline" size="sm" disabled={disabled || uploading || images.length >= MAX_TASTING_IMAGES} onClick={() => fileInput.current?.click()}>
            Välj bilder
          </Button>
          <input ref={fileInput} type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void addFiles(e.target.files)} aria-label="Välj bilder till provningen" />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Första bilden visas störst. Bilder förminskas automatiskt.</p>
      </div>
    </div>
  );
}
