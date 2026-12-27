import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAdmin } from "@/lib/admin-auth";
import { createPublicClient } from "@/lib/public-client";
import { COMBOS_PATH, EDITABLE_PATHS, MAX_TEXT_LENGTH, MENU_PATH, parseCombos, parseMenu, type SiteTextRow } from "@/lib/site-texts";

// Sparade ändringar av sidtexter. Går något fel används standardtexterna, så sajten fungerar ändå.
export const listSiteTexts = createServerFn({ method: "GET" }).handler(async (): Promise<SiteTextRow[]> => {
  try {
    const { data, error } = await createPublicClient().from("site_texts").select("locale, path, value");
    if (error) throw error;
    return data ?? [];
  } catch (error) {
    console.error("Kunde inte läsa sidtexter", error);
    return [];
  }
});

const key = z.object({
  locale: z.enum(["sv", "en"]),
  path: z.string().refine((p) => EDITABLE_PATHS.has(p), "Okänd text."),
});

const saveSchema = z
  .object({
    upserts: z.array(key.extend({ value: z.string().max(MAX_TEXT_LENGTH) })).max(300),
    deletes: z.array(key).max(300),
  })
  .superRefine((data, ctx) => {
    for (const row of data.upserts) {
      if (row.path === MENU_PATH && !parseMenu(row.value)) {
        ctx.addIssue({ code: "custom", message: "Menyn har ett ogiltigt format." });
      }
      if (row.path === COMBOS_PATH && !parseCombos(row.value)) {
        ctx.addIssue({ code: "custom", message: "Kombinationerna har ett ogiltigt format." });
      }
    }
  });

export const saveSiteTexts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(saveSchema)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    if (data.upserts.length > 0) {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("site_texts")
        .upsert(data.upserts.map((r) => ({ ...r, updated_at: now })), { onConflict: "locale,path" });
      if (error) throw new Error(`Texterna kunde inte sparas: ${error.message}`);
    }
    for (const row of data.deletes) {
      const { error } = await supabase.from("site_texts").delete().eq("locale", row.locale).eq("path", row.path);
      if (error) throw new Error(`Texterna kunde inte återställas: ${error.message}`);
    }
    return { ok: true as const };
  });
