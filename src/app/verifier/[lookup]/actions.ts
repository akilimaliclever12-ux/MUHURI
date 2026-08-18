"use server";

// Phase 5 : contrôle d'intégrité. Calcule le SHA-256 du PDF fourni et le compare
// (via RPC) au hash archivé — sans jamais exposer ce dernier.
import { createClient } from "@/lib/supabase/server";
import { sha256Hex } from "@/lib/hash";

export type HashStatus =
  | "match"
  | "mismatch"
  | "not_found"
  | "unhashed"
  | "error";
export type HashState = { status: HashStatus; message?: string } | null;

export async function checkHashAction(
  _prev: HashState,
  formData: FormData,
): Promise<HashState> {
  const lookup = String(formData.get("lookup") ?? "").trim();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Aucun fichier fourni." };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const hash = sha256Hex(bytes);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_document_hash", {
    p_lookup: lookup,
    p_hash: hash,
  });
  if (error) return { status: "error", message: error.message };
  return { status: data as HashStatus };
}
