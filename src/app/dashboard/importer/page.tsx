"use client";

// Import "a posteriori" (Phase 3) : téléverser un PDF → extraction DWS + brouillon,
// puis redirection automatique vers la page de revue humaine.
import { useActionState } from "react";
import Link from "next/link";
import { importAction, type ImportState } from "./actions";

export default function ImporterPage() {
  const [state, formAction, pending] = useActionState<ImportState, FormData>(
    importAction,
    null,
  );

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Link href="/dashboard" className="text-sm text-neutral-500 underline">
        ← Tableau de bord
      </Link>
      <h1 className="mt-4 text-xl font-bold">Enregistrer un document existant</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Téléversez un PDF (diplôme, attestation). MUHURI en extrait les champs via
        Nutrient DWS ; vous les vérifierez à l&apos;étape suivante.
      </p>

      <form action={formAction} className="mt-6 flex items-center gap-3">
        <input
          type="file"
          name="file"
          accept="application/pdf"
          required
          className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-neutral-900 file:px-4 file:py-2 file:text-white"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
        >
          {pending ? "Extraction…" : "Extraire"}
        </button>
      </form>

      {pending && (
        <p className="mt-4 text-sm text-neutral-500">
          Extraction Nutrient DWS en cours…
        </p>
      )}

      {state && "error" in state && (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
    </main>
  );
}
