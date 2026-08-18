"use client";

// Demande d'accès institution (KYB). Le public soumet ; validation manuelle.
import { useActionState } from "react";
import Link from "next/link";
import { submitAccessRequest, type RequestState } from "./actions";

export default function InstitutionsPage() {
  const [state, formAction, pending] = useActionState<RequestState, FormData>(
    submitAccessRequest,
    null,
  );

  if (state?.ok) {
    return (
      <main className="mx-auto max-w-lg px-6 py-16 text-center">
        <Link href="/" className="text-2xl font-bold tracking-tight">
          MUHURI
        </Link>
        <div className="mt-8 rounded-lg bg-emerald-50 p-6">
          <p className="text-lg font-semibold text-emerald-700">
            Demande envoyée ✓
          </p>
          <p className="mt-2 text-sm text-emerald-800">
            Merci. Notre équipe vérifie chaque institution avant de l&apos;autoriser
            à émettre (contrôle KYB). Nous vous contacterons à l&apos;adresse
            indiquée.
          </p>
        </div>
        <Link href="/" className="mt-6 inline-block text-sm text-neutral-500 underline">
          ← Retour à l&apos;accueil
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-6 py-12">
      <Link href="/" className="text-sm text-neutral-500 underline">
        ← Accueil
      </Link>
      <h1 className="mt-4 text-2xl font-bold">Devenir institution émettrice</h1>
      <p className="mt-2 text-sm text-neutral-600">
        Universités, écoles, ONG, Églises et entreprises : demandez l&apos;accès pour
        émettre des documents vérifiables. Chaque institution est validée
        manuellement (KYB) — c&apos;est ce qui garantit la confiance.
      </p>

      <form action={formAction} className="mt-6 flex flex-col gap-4">
        <Field name="institution_name" label="Nom de l'institution *" required />
        <div className="flex flex-col gap-1">
          <label htmlFor="institution_type" className="text-sm font-medium">
            Type d&apos;institution
          </label>
          <select
            id="institution_type"
            name="institution_type"
            className="rounded-lg border border-neutral-300 px-3 py-2.5 outline-none focus:border-neutral-900"
          >
            <option value="">— Sélectionner —</option>
            <option>Université / Institut supérieur</option>
            <option>École secondaire</option>
            <option>ONG</option>
            <option>Église</option>
            <option>Entreprise</option>
            <option>Autre</option>
          </select>
        </div>
        <Field name="contact_name" label="Nom du responsable *" required />
        <Field name="contact_email" label="Email de contact *" type="email" required />
        <div className="flex flex-col gap-1">
          <label htmlFor="message" className="text-sm font-medium">
            Message (facultatif)
          </label>
          <textarea
            id="message"
            name="message"
            rows={3}
            placeholder="Type de documents à émettre, volume estimé…"
            className="rounded-lg border border-neutral-300 px-3 py-2.5 outline-none focus:border-neutral-900"
          />
        </div>

        {state && !state.ok && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
        >
          {pending ? "Envoi…" : "Envoyer la demande"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-neutral-500">
        Déjà autorisé ?{" "}
        <Link href="/login" className="underline">
          Connexion émetteur
        </Link>
      </p>
    </main>
  );
}

function Field({
  name,
  label,
  type = "text",
  required,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        className="rounded-lg border border-neutral-300 px-3 py-2.5 outline-none focus:border-neutral-900"
      />
    </div>
  );
}
