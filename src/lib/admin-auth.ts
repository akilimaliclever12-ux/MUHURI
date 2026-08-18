// Autorisation "super-admin plateforme" : liste blanche d'emails (env).
// Un admin plateforme n'est PAS rattaché à une institution — il valide le KYB.
import "server-only";
import { createClient } from "@/lib/supabase/server";

export function isPlatformAdmin(email?: string | null): boolean {
  if (!email) return false;
  const list = (process.env.MUHURI_ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

/** Renvoie l'utilisateur connecté s'il est admin plateforme, sinon null. */
export async function getAdminUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isPlatformAdmin(user.email)) return null;
  return user;
}
