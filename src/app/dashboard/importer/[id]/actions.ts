"use server";

// Phase 3 : approbation de la revue humaine. Enregistre les champs corrigés,
// horodate la revue, et journalise le diff dans l'audit (traçabilité).
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { signingConfigured, signDocument } from "@/lib/dws";
import { stampQrOnPdf } from "@/lib/pdf";
import { sha256Hex } from "@/lib/hash";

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

  redirect(`/dashboard/importer/${id}`);
}

/**
 * Phase 4 — Émission : estampille QR + code court → signature DWS →
 * SHA-256 du fichier final → archivage → statut `valid`.
 */
export async function issueAction(
  _prev: ReviewState,
  formData: FormData,
): Promise<ReviewState> {
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Document introuvable." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Non authentifié." };

  const { data: doc } = await supabase
    .from("document")
    .select("id, short_code, institution_id, pdf_path, status")
    .eq("id", id)
    .maybeSingle();
  if (!doc) return { error: "Document introuvable." };
  if (doc.status !== "draft") return { error: "Document déjà émis." };
  if (!doc.pdf_path) return { error: "PDF source manquant." };

  // 1. Télécharge le PDF source
  const dl = await supabase.storage.from("documents").download(doc.pdf_path);
  if (dl.error || !dl.data) return { error: "Téléchargement du PDF échoué." };
  let finalBytes: Uint8Array<ArrayBufferLike> = new Uint8Array(
    await dl.data.arrayBuffer(),
  );

  // 2. Estampille QR (URL de vérif avec id imprévisible) + code court.
  //    Base URL dérivée de l'hôte réel de la requête → le QR pointe toujours
  //    vers le domaine servant l'app (localhost en dev, Vercel en prod).
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const site = host
    ? `${proto}://${host}`
    : process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  try {
    finalBytes = await stampQrOnPdf(finalBytes, {
      url: `${site}/verifier/${doc.id}`,
      shortCode: doc.short_code,
    });
  } catch (e) {
    return {
      error: "Estampille échouée : " + (e instanceof Error ? e.message : ""),
    };
  }

  // 3. Signature numérique DWS Processor (dégradation gracieuse si indisponible)
  let signed = false;
  if (signingConfigured()) {
    try {
      finalBytes = await signDocument(finalBytes);
      signed = true;
    } catch (e) {
      await supabase.from("audit_event").insert({
        document_id: id,
        actor_id: user.id,
        action: "sign_failed",
        detail: { message: e instanceof Error ? e.message : "" },
      });
    }
  }

  // 4. Hash du fichier FINAL (source de vérité anti-altération)
  const hash = sha256Hex(finalBytes);

  // 5. Archive le PDF final émis
  const finalPath = `${doc.institution_id}/${doc.id}-issued.pdf`;
  const up = await supabase.storage
    .from("documents")
    .upload(finalPath, new Blob([finalBytes as BlobPart], { type: "application/pdf" }), {
      contentType: "application/pdf",
      upsert: true,
    });
  if (up.error) return { error: "Archivage échoué : " + up.error.message };

  // 6. Émet : statut valid + hash + signature
  const { error } = await supabase
    .from("document")
    .update({ pdf_path: finalPath, pdf_hash: hash, signed, status: "valid" })
    .eq("id", id);
  if (error) return { error: "Émission échouée : " + error.message };

  if (signed) {
    await supabase.from("audit_event").insert({
      document_id: id,
      actor_id: user.id,
      action: "signed",
      detail: {},
    });
  }
  await supabase.from("audit_event").insert({
    document_id: id,
    actor_id: user.id,
    action: "issued",
    detail: { hash, signed },
  });

  // Retour au panneau de confirmation (téléchargement + lien public).
  redirect(`/dashboard/importer/${id}`);
}
