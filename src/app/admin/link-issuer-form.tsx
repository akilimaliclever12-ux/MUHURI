"use client";

// Rattache un émetteur (compte existant) à une institution validée.
import { useActionState } from "react";
import { linkIssuer, type LinkState } from "./actions";

export function LinkIssuerForm({
  institutions,
}: {
  institutions: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState<LinkState, FormData>(
    linkIssuer,
    null,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex flex-1 flex-col gap-1">
        <label htmlFor="email" className="text-xs font-medium">
          Email de l&apos;émetteur (compte déjà créé)
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          placeholder="emetteur@institution.cd"
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1">
        <label htmlFor="institution_id" className="text-xs font-medium">
          Institution
        </label>
        <select
          id="institution_id"
          name="institution_id"
          required
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
        >
          <option value="">— Sélectionner —</option>
          {institutions.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
      >
        {pending ? "…" : "Rattacher"}
      </button>
      {state && (
        <p
          className={`text-xs ${state.ok ? "text-emerald-700" : "text-red-600"}`}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
