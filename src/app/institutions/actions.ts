"use server";

// Soumission d'une demande d'accès institution (onboarding KYB).
import { createClient } from "@/lib/supabase/server";

export type RequestState =
  | { ok: true }
  | { ok: false; error: string }
  | null;

export async function submitAccessRequest(
  _prev: RequestState,
  formData: FormData,
): Promise<RequestState> {
  const institution_name = String(formData.get("institution_name") ?? "").trim();
  const institution_type = String(formData.get("institution_type") ?? "").trim();
  const contact_name = String(formData.get("contact_name") ?? "").trim();
  const contact_email = String(formData.get("contact_email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!institution_name || !contact_name || !contact_email) {
    return { ok: false, error: "Nom de l'institution, contact et email sont requis." };
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact_email)) {
    return { ok: false, error: "Adresse email invalide." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("access_request").insert({
    institution_name,
    institution_type: institution_type || null,
    contact_name,
    contact_email,
    message: message || null,
    status: "pending",
  });
  if (error) return { ok: false, error: "Échec de l'envoi : " + error.message };

  return { ok: true };
}
