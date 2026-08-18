"use client";

// Formulaire de revue humaine : champs éditables, champs douteux surlignés.
import { useActionState } from "react";
import { approveAction, type ReviewState } from "./actions";

export type ReviewField = {
  key: "holder_name" | "title" | "issue_date";
  label: string;
  value: string;
  confidence: number;
  flagged: boolean;
};

export function ReviewForm({
  id,
  fields,
}: {
  id: string;
  fields: ReviewField[];
}) {
  const [state, formAction, pending] = useActionState<ReviewState, FormData>(
    approveAction,
    null,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />

      {fields.map((f) => (
        <div
          key={f.key}
          className={`rounded-lg border p-3 ${
            f.flagged ? "border-amber-300 bg-amber-50" : "border-neutral-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <label htmlFor={f.key} className="text-xs uppercase tracking-wide text-neutral-500">
              {f.label}
            </label>
            <span
              className={`text-xs font-medium ${
                f.flagged ? "text-amber-700" : "text-emerald-700"
              }`}
            >
              confiance {Math.round(f.confidence * 100)}%
            </span>
          </div>
          <input
            id={f.key}
            name={f.key}
            type={f.key === "issue_date" ? "date" : "text"}
            defaultValue={f.value}
            placeholder="—"
            className="mt-1 w-full rounded border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
          />
          {f.flagged && (
            <p className="mt-1 text-xs text-amber-700">
              Confiance faible — vérifiez contre le document à gauche.
            </p>
          )}
        </div>
      ))}

      {state && "error" in state && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-emerald-600 px-4 py-2.5 font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {pending ? "Enregistrement…" : "Approuver et enregistrer"}
      </button>
    </form>
  );
}
