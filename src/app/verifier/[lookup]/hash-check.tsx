"use client";

// Contrôle d'intégrité côté vérificateur : téléverser le PDF reçu → comparaison
// au hash archivé → détection d'altération.
import { useActionState } from "react";
import { checkHashAction, type HashState } from "./actions";

const RESULT: Record<
  Exclude<NonNullable<HashState>["status"], never>,
  { label: string; cls: string }
> = {
  match: {
    label: "✓ Fichier authentique — identique à l'original archivé.",
    cls: "bg-emerald-50 text-emerald-700",
  },
  mismatch: {
    label: "✕ Fichier ALTÉRÉ — ne correspond pas à l'original archivé.",
    cls: "bg-red-50 text-red-700",
  },
  not_found: {
    label: "Document introuvable pour ce code.",
    cls: "bg-neutral-100 text-neutral-600",
  },
  unhashed: {
    label: "Ce document n'a pas encore d'empreinte archivée.",
    cls: "bg-amber-50 text-amber-700",
  },
  error: {
    label: "Erreur lors du contrôle.",
    cls: "bg-red-50 text-red-700",
  },
};

export function HashCheck({ lookup }: { lookup: string }) {
  const [state, formAction, pending] = useActionState<HashState, FormData>(
    checkHashAction,
    null,
  );

  return (
    <details className="rounded-lg border border-neutral-200 p-3">
      <summary className="cursor-pointer text-sm font-medium">
        Contrôler l&apos;intégrité du fichier PDF
      </summary>
      <p className="mt-2 text-xs text-neutral-500">
        Téléversez le PDF que vous avez reçu : MUHURI vérifie qu&apos;il est
        identique, octet pour octet, à l&apos;original archivé.
      </p>
      <form action={formAction} className="mt-3 flex items-center gap-2">
        <input type="hidden" name="lookup" value={lookup} />
        <input
          type="file"
          name="file"
          accept="application/pdf"
          required
          className="block w-full text-xs file:mr-2 file:rounded file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-white"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 rounded bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-700 disabled:opacity-50"
        >
          {pending ? "…" : "Contrôler"}
        </button>
      </form>
      {state && (
        <p className={`mt-3 rounded px-3 py-2 text-sm ${RESULT[state.status].cls}`}>
          {state.message ?? RESULT[state.status].label}
        </p>
      )}
    </details>
  );
}
