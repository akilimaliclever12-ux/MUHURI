"use client";

// Bouton d'émission (Phase 4) : estampille QR + signature DWS + hash + archive.
import { useActionState } from "react";
import { issueAction, type ReviewState } from "./actions";

export function IssueForm({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState<ReviewState, FormData>(
    issueAction,
    null,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm text-neutral-600">
        Revue validée. L&apos;émission va estampiller un QR code + le code court,
        signer numériquement via Nutrient DWS, calculer l&apos;empreinte SHA-256 et
        archiver le document.
      </p>
      {state && "error" in state && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-neutral-900 px-4 py-2.5 font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
      >
        {pending ? "Émission en cours…" : "Émettre le document"}
      </button>
    </form>
  );
}
