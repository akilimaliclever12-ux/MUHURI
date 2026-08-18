"use server";

// Phase 3 : approbation de la revue humaine. Enregistre les champs corrigés,
// horodate la revue, et journalise le diff dans l'audit (traçabilité).
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ReviewState = { error: string } | null;

export async function approveAction(
  _prev: ReviewState,
  formData: FormData,
): Promise<ReviewState> {
  const id = String(formData.get("id") ?? "");
  const holder_name = String(formData.get("holder_name") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const issue_date = String(formData.get("issue_date") ?? "").trim();

  if (!id) return { error: "Document introuvable." };
  if (!holder_name || !title) {
    return { error: "Le titulaire et l'intitulé sont obligatoires." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Non authentifié." };

  const { data: before } = await supabase
    .from("document")
    .select("holder_name, title, issue_date, status")
    .eq("id", id)
    .maybeSingle();
  if (!before) return { error: "Document introuvable." };
  if (before.status !== "draft") {
    return { error: "Ce document n'est plus un brouillon." };
  }

  // Diff pour l'audit
  const changes: Record<string, { from: string; to: string }> = {};
  if ((before.holder_name ?? "") !== holder_name)
    changes.holder_name = { from: before.holder_name ?? "", to: holder_name };
  if ((before.title ?? "") !== title)
    changes.title = { from: before.title ?? "", to: title };
  const beforeDate = (before.issue_date as string | null) ?? "";
  if (beforeDate !== (issue_date || ""))
    changes.issue_date = { from: beforeDate, to: issue_date || "" };

  const { error } = await supabase
    .from("document")
    .update({
      holder_name,
      title,
      issue_date: issue_date || null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { error: "Échec de l'enregistrement : " + error.message };

  await supabase.from("audit_event").insert({
    document_id: id,
    actor_id: user.id,
    action: "reviewed",
    detail: { changes },
  });

  redirect("/dashboard");
}
