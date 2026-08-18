// Client Supabase service-role — SERVEUR UNIQUEMENT (bypass RLS).
// À réserver aux opérations d'administration/pipeline explicites. Ne jamais
// importer dans un composant client.
import "server-only";
import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
