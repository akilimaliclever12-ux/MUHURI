// Page de revue humaine (Phase 3) : PDF à gauche, champs extraits éditables à
// droite, journal d'audit en bas. Cœur "human-in-the-loop" du challenge DWS.
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ExtractedField } from "@/lib/extraction";
import { ReviewForm, type ReviewField } from "./review-form";
import { IssueForm } from "./issue-form";

const LABELS: Record<ReviewField["key"], string> = {
  holder_name: "Titulaire",
  title: "Intitulé",
  issue_date: "Date de délivrance",
};

type AuditRow = {
  id: string;
  action: string;
  detail: Record<string, unknown> | null;
  created_at: string;
};

function Field({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="mt-1">
      <dt className="text-xs uppercase tracking-wide text-neutral-500">{label}</dt>
      <dd className={`${mono ? "break-all font-mono text-xs" : "text-sm"} font-medium`}>
        {value}
      </dd>
    </div>
  );
}

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: doc } = await supabase
    .from("document")
    .select(
      "id, short_code, holder_name, title, issue_date, status, pdf_path, extraction, reviewed_at, signed, pdf_hash",
    )
    .eq("id", id)
    .maybeSingle();
  if (!doc) notFound();

  const extraction = (doc.extraction as ExtractedField[] | null) ?? [];
  const byKey = (k: ReviewField["key"]) => extraction.find((f) => f.key === k);
  const currentValue: Record<ReviewField["key"], string> = {
    holder_name: doc.holder_name ?? "",
    title: doc.title ?? "",
    issue_date: (doc.issue_date as string | null) ?? "",
  };
  const fields: ReviewField[] = (
    ["holder_name", "title", "issue_date"] as const
  ).map((key) => ({
    key,
    label: LABELS[key],
    value: currentValue[key],
    confidence: byKey(key)?.confidence ?? 0,
    flagged: byKey(key)?.flagged ?? true,
  }));

  const { data: signed } = doc.pdf_path
    ? await supabase.storage.from("documents").createSignedUrl(doc.pdf_path, 300)
    : { data: null };

  // URL de téléchargement (pièce jointe) du document émis.
  const { data: download } =
    doc.pdf_path && doc.status === "valid"
      ? await supabase.storage
          .from("documents")
          .createSignedUrl(doc.pdf_path, 300, { download: `${doc.short_code}.pdf` })
      : { data: null };

  const { data: audit } = await supabase
    .from("audit_event")
    .select("id, action, detail, created_at")
    .eq("document_id", id)
    .order("created_at", { ascending: true });

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <Link href="/dashboard" className="text-sm text-neutral-500 underline">
        ← Tableau de bord
      </Link>

      <div className="mt-3 flex items-center justify-between">
        <h1 className="text-xl font-bold">Revue du document</h1>
        <span className="font-mono text-sm text-neutral-500">
          {doc.short_code}
        </span>
      </div>
      <p className="mt-1 text-sm text-neutral-500">
        Vérifiez les champs extraits contre le document. Les champs signalés sont
        à confiance faible.
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* PDF original */}
        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-2">
          {signed?.signedUrl ? (
            <iframe
              src={signed.signedUrl}
              className="h-[600px] w-full rounded"
              title="Document original"
            />
          ) : (
            <p className="p-6 text-center text-sm text-neutral-400">
              Aperçu du PDF indisponible.
            </p>
          )}
        </div>

        {/* Colonne droite : revue → émission → émis (selon statut) */}
        {doc.status === "valid" ? (
          <div className="flex flex-col gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-lg font-semibold text-emerald-700">
              ✓ Document émis
            </p>
            <dl className="text-sm">
              <Field label="Titulaire" value={doc.holder_name ?? ""} />
              <Field label="Intitulé" value={doc.title ?? ""} />
              <Field
                label="Signé numériquement"
                value={doc.signed ? "oui (Nutrient DWS)" : "non"}
              />
              {doc.pdf_hash && (
                <Field label="Empreinte SHA-256" value={doc.pdf_hash} mono />
              )}
            </dl>
            {download?.signedUrl && (
              <a
                href={download.signedUrl}
                className="rounded-lg border border-emerald-600 px-4 py-2 text-center font-medium text-emerald-700 hover:bg-emerald-100"
              >
                Télécharger le document estampillé (PDF)
              </a>
            )}
            <Link
              href={`/verifier/${doc.short_code}`}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-center font-medium text-white hover:bg-emerald-700"
            >
              Voir la page publique de vérification →
            </Link>
          </div>
        ) : doc.reviewed_at ? (
          <IssueForm id={doc.id} />
        ) : (
          <ReviewForm id={doc.id} fields={fields} />
        )}
      </div>

      {/* Journal d'audit */}
      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-400">
          Journal d&apos;audit
        </h2>
        <ol className="mt-3 space-y-2">
          {(audit as AuditRow[] | null)?.map((e) => (
            <li
              key={e.id}
              className="flex items-start gap-3 rounded border border-neutral-200 px-3 py-2 text-sm"
            >
              <span className="rounded bg-neutral-100 px-2 py-0.5 text-xs font-medium">
                {e.action}
              </span>
              <span className="text-neutral-500">
                {new Date(e.created_at).toLocaleString("fr-FR")}
              </span>
            </li>
          ))}
          {(!audit || audit.length === 0) && (
            <li className="text-sm text-neutral-400">Aucun événement.</li>
          )}
        </ol>
      </section>
    </main>
  );
}
