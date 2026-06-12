import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Szerver oldali Supabase kliens a Storage-hoz.
 * A service role kulcsot használja, ezért SOHA nem kerülhet a böngészőbe —
 * csak Server Actionökből / route handlerből hívható.
 */
const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const KEPEK_BUCKET = process.env.SUPABASE_BUCKET ?? "ruha-kepek";

let cachedClient: ReturnType<typeof createClient> | null = null;

export function getStorageClient() {
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Hiányzó Supabase Storage konfiguráció. Állítsd be a SUPABASE_URL és SUPABASE_SERVICE_ROLE_KEY környezeti változókat."
    );
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });
  }
  return cachedClient;
}

export function isStorageConfigured() {
  return Boolean(supabaseUrl && serviceRoleKey);
}
