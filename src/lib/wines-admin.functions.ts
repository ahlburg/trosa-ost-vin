import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAdmin } from "@/lib/admin-auth";
import { getSupabaseConfig } from "@/integrations/supabase/config";
import { adjustPrice, bulkInputSchema, isOwnWineImage, saveWineSchema, type AdminWine } from "@/lib/wine-admin";

export const listAdminWines = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminWine[]> => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { data, error } = await supabase
      .from("wines")
      .select("*")
      .order("producer", { ascending: true })
      .order("name", { ascending: true })
      .limit(2000);
    if (error) throw new Error("Vinerna kunde inte hämtas.");
    return data as AdminWine[];
  });

export const saveWine = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(saveWineSchema)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    if (data.wine.image_url && !isOwnWineImage(data.wine.image_url, getSupabaseConfig().url)) {
      throw new Error("Bilden måste vara uppladdad via sidan.");
    }
    const query = data.id
      ? supabase.from("wines").update(data.wine).eq("id", data.id)
      : supabase.from("wines").insert(data.wine);
    const { data: saved, error } = await query.select("id").single();
    if (error) throw new Error(`Vinet kunde inte sparas: ${error.message}`);
    return { id: saved.id };
  });

export const deleteWine = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { error } = await supabase.from("wines").delete().eq("id", data.id);
    if (error) throw new Error("Vinet kunde inte tas bort.");
    return { ok: true as const };
  });

// Åtgärd på flera valda viner. Returnerar hur många som ändrades.
export const bulkUpdateWines = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(bulkInputSchema)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { ids, action } = data;
    const fail = (what: string) => new Error(`${what} kunde inte utföras.`);

    if (action.type === "delete") {
      const { data: rows, error } = await supabase.from("wines").delete().in("id", ids).select("id");
      if (error) throw fail("Raderingen");
      return { changed: rows?.length ?? 0, skipped: 0 };
    }
    if (
      action.type === "setStock" || action.type === "setCategory" || action.type === "glassOff" ||
      action.type === "setSoldOut" || action.type === "setHidden" || action.type === "setYabie" ||
      action.type === "setSupplier" || action.type === "setStorage"
    ) {
      const patch =
        action.type === "setStock" ? { stock_bottles: action.stock }
        : action.type === "setCategory" ? { category: action.category }
        : action.type === "setSoldOut" ? (action.value ? { sold_out: true, stock_bottles: 0 } : { sold_out: false })
        : action.type === "setHidden" ? { hidden: action.value }
        : action.type === "setYabie" ? { synced_with_yabie: action.value }
        : action.type === "setSupplier" ? { supplier: action.value }
        : action.type === "setStorage" ? { storage_location: action.value }
        : { by_the_glass: false };
      const { data: rows, error } = await supabase.from("wines").update(patch).in("id", ids).select("id");
      if (error) throw fail("Ändringen");
      return { changed: rows?.length ?? 0, skipped: 0 };
    }
    if (action.type === "glassOn") {
      // Bara viner som redan har ett glaspris kan sättas på glas.
      const { data: rows, error } = await supabase
        .from("wines").update({ by_the_glass: true }).in("id", ids).not("glass_price_inc_vat", "is", null).select("id");
      if (error) throw fail("Ändringen");
      const changed = rows?.length ?? 0;
      return { changed, skipped: ids.length - changed };
    }
    // adjustPrice
    const { data: rows, error } = await supabase.from("wines").select("id, bottle_price_inc_vat, glass_price_inc_vat").in("id", ids);
    if (error) throw fail("Prisjusteringen");
    let changed = 0;
    for (let i = 0; i < (rows ?? []).length; i += 20) {
      const chunk = (rows ?? []).slice(i, i + 20);
      const results = await Promise.all(
        chunk.map((r) => {
          const patch: { bottle_price_inc_vat: number; glass_price_inc_vat?: number } = {
            bottle_price_inc_vat: adjustPrice(Number(r.bottle_price_inc_vat), action.percent),
          };
          if (action.includeGlass && r.glass_price_inc_vat !== null) {
            patch.glass_price_inc_vat = adjustPrice(Number(r.glass_price_inc_vat), action.percent);
          }
          return supabase.from("wines").update(patch).eq("id", r.id);
        }),
      );
      if (results.some((res) => res.error)) throw fail("Prisjusteringen");
      changed += chunk.length;
    }
    return { changed, skipped: 0 };
  });
