import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAdmin } from "@/lib/admin-auth";
import { getSupabaseConfig } from "@/integrations/supabase/config";
import { isOwnWineImage, saveWineSchema, type AdminWine } from "@/lib/wine-admin";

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
