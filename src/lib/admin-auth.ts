import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

// Gemensam kontroll för alla adminfunktioner (provningar, bokningar, viner).
export async function assertAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { error: bootstrapError } = await supabase.rpc("bootstrap_owner_role");
  if (bootstrapError) throw new Error("Behörigheten kunde inte kontrolleras.");

  const { data: isAdmin, error } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });
  if (error) throw new Error("Behörigheten kunde inte kontrolleras.");
  if (!isAdmin) throw new Error("Endast barens administratör kan hantera provningar och viner.");
}
