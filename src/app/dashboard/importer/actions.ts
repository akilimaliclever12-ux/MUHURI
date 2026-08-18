"use server";

// Action serveur (Phase 3) : PDF → extraction DWS → stockage + brouillon +
// journal d'audit, puis redirection vers la page de revue humaine.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { dwsConfigured, parseDocument } from "@/lib/dws";
import {
  mapElementsToFields,
  mockExtraction,
  type ExtractedField,
} from "@/lib/extraction";
import { generateShortCode } from "@/lib/shortcode";

export type ImportState = { error: string } | null;

export async function importAction(
  _prev: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Non authentifié." };

  const { data: profile } = await supabase
    .from("app_user")
    .select("institution_id")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) return { error: "Compte non rattaché à une institution." };
  const institutionId = profile.institution_id as string;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Aucun fichier fourni." };
  }
  if (file.type && file.type !== "application/pdf") {
    return { error: "Le fichier doit être un PDF." };
  }

  // ── Extraction (DWS réel, ou mock si pas de clé) ──
  let fields: ExtractedField[];
  let source: "dws" | "mock";
  try {
    if (!dwsConfigured()) {
      const m = mockExtraction();
      fields = m.fields;
      source = m.source;
    } else {
      fields = mapElementsToFields(await parseDocument(file));
      source = "dws";
    }
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Échec de l'extraction.",
    };
  }
  const val = (k: ExtractedField["key"]) =>
    fields.find((f) => f.key === k)?.value ?? "";

  // ── Archive le PDF téléversé (chemin scopé institution) ──
  const id = crypto.randomUUID();
  const path = `${institutionId}/${id}.pdf`;
  const up = await supabase.storage
    .from("documents")
    .upload(path, file, { contentType: "application/pdf", upsert: true });
  if (up.error) return { error: "Téléversement échoué : " + up.error.message };

  // ── Crée le brouillon (réserve id + code court, avec anti-collision) ──
  let lastErr: string | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { error } = await supabase.from("document").insert({
      id,
      short_code: generateShortCode(),
      institution_id: institutionId,
      holder_name: val("holder_name"),
      title: val("title"),
      issue_date: val("issue_date") || null,
      status: "draft",
      issue_mode: "a_posteriori",
      pdf_path: path,
      extraction: fields,
      created_by: user.id,
    });
    if (!error) {
      lastErr = null;
      break;
    }
    lastErr = error.message;
    if (error.code !== "23505") break; // seule une collision de code court se rejoue
  }
  if (lastErr) return { error: "Enregistrement échoué : " + lastErr };

  await supabase.from("audit_event").insert({
    document_id: id,
    actor_id: user.id,
    action: "extracted",
    detail: { source, fields },
  });

  redirect(`/dashboard/importer/${id}`);
}
