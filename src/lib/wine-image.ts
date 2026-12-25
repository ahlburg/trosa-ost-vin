// Klientkod: förminskar en bild i webbläsaren och laddar upp den till Supabase Storage.
import { supabase } from "@/integrations/supabase/client";
import { MAX_WINE_IMAGE_BYTES, WINE_IMAGE_BUCKET } from "@/lib/wine-admin";

const MAX_SIDE = 1200;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  if (!blob) throw new Error("Bilden kunde inte bearbetas.");
  return blob;
}

/** Gör om en bild som servern har hämtat till en fil som kan laddas upp. */
export function base64ToFile(base64: string, type: string, name: string): File {
  return new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], name, { type });
}

// Returnerar den publika adressen och filnamnet i bucketen.
export async function uploadWineImage(file: File, folder = ""): Promise<{ url: string; path: string }> {
  if (!ACCEPTED.includes(file.type)) throw new Error("Välj en bild i formatet JPG, PNG eller WebP.");
  if (file.size > MAX_WINE_IMAGE_BYTES * 3) throw new Error("Bilden är för stor. Välj en under 15 MB.");
  const blob = await shrink(file);
  if (blob.size > MAX_WINE_IMAGE_BYTES) throw new Error("Bilden blev för stor efter förminskning.");
  const path = `${folder ? `${folder}/` : ""}${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from(WINE_IMAGE_BUCKET).upload(path, blob, {
    contentType: "image/webp",
    cacheControl: "31536000",
  });
  if (error) throw new Error("Bilden kunde inte laddas upp. Är du inloggad som administratör?");
  const { data } = supabase.storage.from(WINE_IMAGE_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
}

// Städning: misslyckas tyst, eftersom en kvarglömd fil inte är kritisk.
export async function removeWineImageFile(path: string | null): Promise<void> {
  if (!path) return;
  await supabase.storage.from(WINE_IMAGE_BUCKET).remove([path]).catch(() => undefined);
}
