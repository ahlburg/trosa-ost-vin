import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAdmin } from "@/lib/admin-auth";
import {
  certainHit,
  hitImages,
  isVingruppenImage,
  MAX_VINGRUPPEN_IMAGE_BYTES,
  parseVingruppenGrapes,
  parseVingruppenSearch,
  searchTerms,
  VINGRUPPEN_COLUMNS,
  vingruppenDownloadUrl,
  vingruppenSearchUrl,
  type VingruppenDetails,
  type VingruppenRow,
} from "@/lib/vingruppen";

const MAX_HITS = 30;

/** Söker i Vingruppens prislista. Alla ord måste finnas i artikelnummer, producent, namn, årgång, region eller land. */
export const searchVingruppen = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ query: z.string().trim().min(2).max(100) }))
  .handler(async ({ data, context }): Promise<{ rows: VingruppenRow[]; more: boolean }> => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const terms = searchTerms(data.query);
    if (terms.length === 0) return { rows: [], more: false };
    let query = supabase.from("vingruppen_prislista").select(VINGRUPPEN_COLUMNS);
    for (const term of terms) query = query.like("sok", `%${term}%`);
    const { data: rows, error } = await query
      .order("producent")
      .order("namn")
      .order("argang", { ascending: false })
      .order("volym_ml")
      .order("id")
      .limit(MAX_HITS + 1);
    if (error) throw new Error("Prislistan kunde inte hämtas.");
    return { rows: rows.slice(0, MAX_HITS), more: rows.length > MAX_HITS };
  });

async function fetchVingruppen(url: string): Promise<Response> {
  let response: Response;
  try {
    // Omdirigeringar följs inte, så att servern aldrig hämtar något från en annan webbplats.
    response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new Error("Vingruppen.se svarar inte. Försök igen om en stund.");
  }
  if (!response.ok) throw new Error(`Vingruppen.se kunde inte läsas (${response.status}).`);
  return response;
}

/** Letar upp bilder och druvor på vingruppen.se: först på artikelnummer, annars på vinets namn. */
export const findVingruppenDetails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data, context }): Promise<VingruppenDetails> => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { data: row, error } = await supabase
      .from("vingruppen_prislista")
      .select("art_nr, namn, argang, volym_ml")
      .eq("id", data.id)
      .single();
    if (error) throw new Error("Vinet finns inte i prislistan.");
    for (const query of [row.art_nr, row.namn]) {
      if (!query) continue;
      const response = await fetchVingruppen(vingruppenSearchUrl(query));
      const hits = parseVingruppenSearch(await response.text(), row);
      if (hits.length === 0) continue;
      const hit = certainHit(hits, row.namn);
      // Druvorna står bara på vinets egen sida. Går den inte att läsa visas bilderna ändå.
      const grapes = hit
        ? await fetchVingruppen(hit.pageUrl)
            .then((page) => page.text())
            .then(parseVingruppenGrapes)
            .catch(() => null)
        : null;
      return { images: hitImages(hits), grapes };
    }
    return { images: [], grapes: null };
  });

/** Hämtar en vald bild via servern, eftersom webbläsaren inte får läsa bilder från en annan webbplats. */
export const downloadVingruppenImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ url: z.string().max(500).refine(isVingruppenImage, "Ogiltig bildadress.") }),
  )
  .handler(async ({ data, context }): Promise<{ base64: string; type: string }> => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const response = await fetchVingruppen(vingruppenDownloadUrl(data.url));
    const type = (response.headers.get("content-type") ?? "").split(";")[0]!.trim();
    if (!["image/jpeg", "image/png", "image/webp"].includes(type))
      throw new Error("Vingruppen.se skickade ingen bild.");
    if (Number(response.headers.get("content-length") ?? 0) > MAX_VINGRUPPEN_IMAGE_BYTES)
      throw new Error("Bilden är för stor.");
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > MAX_VINGRUPPEN_IMAGE_BYTES) throw new Error("Bilden är för stor.");
    return { base64: Buffer.from(buffer).toString("base64"), type };
  });
