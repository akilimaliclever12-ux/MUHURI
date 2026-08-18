// Back-office admin plateforme : valider les demandes d'accès (KYB) et
// rattacher les émetteurs aux institutions. Accès réservé à la liste blanche.
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isPlatformAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { approveRequest, rejectRequest } from "./actions";
import { LinkIssuerForm } from "./link-issuer-form";

type AccessRequest = {
  id: string;
  institution_name: string;
  institution_type: string | null;
  contact_name: string;
  contact_email: string;
  message: string | null;
  created_at: string;
};

type Institution = { id: string; name: string; kyb_status: string };

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isPlatformAdmin(user.email)) notFound();

  const db = createAdminClient();
  const { data: requests } = await db
    .from("access_request")
    .select(
      "id, institution_name, institution_type, contact_name, contact_email, message, created_at",
    )
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  const { data: institutions } = await db
    .from("institution")
    .select("id, name, kyb_status")
    .order("name");

  const reqs = (requests as AccessRequest[] | null) ?? [];
  const insts = (institutions as Institution[] | null) ?? [];

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Back-office admin</h1>
        <Link href="/dashboard" className="text-sm text-neutral-500 underline">
          Tableau de bord →
        </Link>
      </div>
      <p className="mt-1 text-sm text-neutral-500">
        Validez les institutions (contrôle KYB) et rattachez leurs émetteurs.
      </p>

      {/* Demandes d'accès en attente */}
      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-400">
          Demandes d&apos;accès en attente ({reqs.length})
        </h2>
        <div className="mt-3 flex flex-col gap-3">
          {reqs.map((r) => (
            <div key={r.id} className="rounded-lg border border-neutral-200 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{r.institution_name}</p>
                  <p className="text-xs text-neutral-500">
                    {r.institution_type ?? "type non précisé"} · {r.contact_name} ·{" "}
                    <a href={`mailto:${r.contact_email}`} className="underline">
                      {r.contact_email}
                    </a>
                  </p>
                  {r.message && (
                    <p className="mt-2 text-sm text-neutral-600">{r.message}</p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <form action={approveRequest}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="name" value={r.institution_name} />
                    <button className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700">
                      Approuver
                    </button>
                  </form>
                  <form action={rejectRequest}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="rounded border border-neutral-300 px-3 py-1.5 text-xs text-neutral-600 hover:border-red-400 hover:text-red-600">
                      Rejeter
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ))}
          {reqs.length === 0 && (
            <p className="rounded-lg border border-dashed border-neutral-200 px-4 py-6 text-center text-sm text-neutral-400">
              Aucune demande en attente.
            </p>
          )}
        </div>
      </section>

      {/* Rattacher un émetteur */}
      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-400">
          Rattacher un émetteur
        </h2>
        <p className="mt-1 text-xs text-neutral-500">
          Après approbation : l&apos;émetteur crée un compte sur{" "}
          <code>/login</code>, puis vous le rattachez ici à son institution.
        </p>
        <div className="mt-3 rounded-lg border border-neutral-200 p-4">
          {insts.length > 0 ? (
            <LinkIssuerForm institutions={insts.map((i) => ({ id: i.id, name: i.name }))} />
          ) : (
            <p className="text-sm text-neutral-400">
              Aucune institution. Approuvez d&apos;abord une demande.
            </p>
          )}
        </div>
      </section>

      {/* Institutions validées */}
      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-400">
          Institutions ({insts.length})
        </h2>
        <ul className="mt-3 divide-y divide-neutral-200 rounded-lg border border-neutral-200">
          {insts.map((i) => (
            <li key={i.id} className="flex items-center justify-between px-4 py-2 text-sm">
              <span>{i.name}</span>
              <span className="text-xs text-neutral-500">{i.kyb_status}</span>
            </li>
          ))}
          {insts.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-neutral-400">
              Aucune institution.
            </li>
          )}
        </ul>
      </section>
    </main>
  );
}
