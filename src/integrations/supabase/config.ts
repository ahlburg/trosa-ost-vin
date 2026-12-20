// Gemensam källa för Supabase-adressen och den publika nyckeln på servern.
// VITE_-värdena bakas in i bygget, så de finns alltid. Körtidsvariablerna (SUPABASE_URL och
// SUPABASE_PUBLISHABLE_KEY) används bara som reserv, eftersom hostingen inte alltid för dem vidare.
export function getSupabaseConfig(): { url: string; key: string } {
  const runtimeEnv = typeof process !== "undefined" ? process.env : {};
  const url = import.meta.env["VITE_SUPABASE_URL"] || runtimeEnv["SUPABASE_URL"];
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || runtimeEnv["SUPABASE_PUBLISHABLE_KEY"];

  if (!url || !key) {
    const missing = [...(!url ? ["VITE_SUPABASE_URL"] : []), ...(!key ? ["VITE_SUPABASE_PUBLISHABLE_KEY"] : [])];
    const message = `Missing Supabase environment variable(s): ${missing.join(", ")}. Set them as build variables in the hosting settings (or in .env locally) and deploy again.`;
    console.error(`[Supabase] ${message}`);
    throw new Error(message);
  }
  return { url: url.replace(/\/+$/, ""), key };
}
