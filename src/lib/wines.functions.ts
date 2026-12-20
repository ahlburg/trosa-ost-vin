import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";

import { WINE_COLUMNS, type WineRow } from "@/lib/wines";

type RawWine = Omit<WineRow, "bottle_price_inc_vat" | "glass_price_inc_vat"> & {
  bottle_price_inc_vat: number | string;
  glass_price_inc_vat: number | string | null;
};

// Läser den publika vinlistan. Radnivåsäkerheten (RLS) i databasen avgör vilka viner som syns.
export const listWines = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ wines: WineRow[]; failed: boolean }> => {
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const db = supabase as unknown as SupabaseClient;
      const { data, error } = await db.from("wines").select(WINE_COLUMNS).order("producer").order("name");
      if (error) throw error;
      const wines = ((data ?? []) as unknown as RawWine[]).map((row) => ({
        ...row,
        bottle_price_inc_vat: Number(row.bottle_price_inc_vat),
        glass_price_inc_vat: row.glass_price_inc_vat == null ? null : Number(row.glass_price_inc_vat),
      }));
      return { wines, failed: false };
    } catch (error) {
      console.error("Kunde inte läsa vinlistan", error);
      return { wines: [], failed: true };
    }
  },
);
