import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAdmin } from "@/lib/admin-auth";
import {
  MAX_SYSTEMBOLAGET_IMAGE_BYTES,
  parseSystembolagetProduct,
  systembolagetPageUrl,
  type SystembolagetImage,
} from "@/lib/systembolaget";

const MAX_REDIRECTS = 3;

async function fetchOnce(url: string): Promise<Response> {
  try {
    return await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new Error("Systembolaget.se svarar inte. Försök igen om en stund.");
  }
}

/** Hämtar en produktsida. Omdirigeringar följs bara till andra produktsidor på systembolaget.se. */
async function fetchProductPage(url: string): Promise<{ html: string; pageUrl: string }> {
  let pageUrl = url;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const response = await fetchOnce(pageUrl);
    if (response.ok) return { html: await response.text(), pageUrl };
    const location = response.headers.get("location");
    const next =
      response.status >= 300 && response.status < 400 && location
        ? systembolagetPageUrl(new URL(location, pageUrl).href)
        : null;
    if (next) {
      pageUrl = next;
      continue;
    }
    if (response.status === 404 || location)
      throw new Error("Vinet hittades inte på systembolaget.se. Kontrollera numret eller länken.");
    throw new Error(`Systembolaget.se kunde inte läsas (${response.status}).`);
  }
  throw new Error("Systembolaget.se kunde inte läsas.");
}

/** Hämtar produktbilden för ett vin på systembolaget.se, från en länk eller ett artikelnummer. */
export const fetchSystembolagetImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ product: z.string().trim().min(1).max(500) }))
  .handler(async ({ data, context }): Promise<SystembolagetImage> => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const url = systembolagetPageUrl(data.product);
    if (!url)
      throw new Error("Ange ett artikelnummer eller en länk till vinet på systembolaget.se.");
    const { html, pageUrl } = await fetchProductPage(url);
    const { title, imageUrl } = parseSystembolagetProduct(html);
    if (!imageUrl) throw new Error("Systembolaget.se har ingen bild på det här vinet.");

    const response = await fetchOnce(imageUrl);
    if (!response.ok) throw new Error(`Bilden kunde inte hämtas (${response.status}).`);
    const type = (response.headers.get("content-type") ?? "").split(";")[0]!.trim();
    if (!["image/jpeg", "image/png", "image/webp"].includes(type))
      throw new Error("Systembolaget.se skickade ingen bild.");
    if (Number(response.headers.get("content-length") ?? 0) > MAX_SYSTEMBOLAGET_IMAGE_BYTES)
      throw new Error("Bilden är för stor.");
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > MAX_SYSTEMBOLAGET_IMAGE_BYTES) throw new Error("Bilden är för stor.");
    return { title, pageUrl, base64: Buffer.from(buffer).toString("base64"), type };
  });
