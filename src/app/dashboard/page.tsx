// Back-office émetteur : liste des documents de l'institution (RLS-scopé).
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isPlatformAdmin } from "@/lib/admin-auth";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const admin = isPlatformAdmin(user.email);

  // Profil applicatif (institution + rôle). RLS : ne renvoie que le sien.
  const { data: profile } = await supabase
    .from("app_user")
    .select("full_name, role, institution:institution_id (name)")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="text-xl font-bold">Compte non rattaché</h1>
        <p className="mt-3 text-sm text-neutral-600">
          Ce compte n&apos;est relié à aucune institution. Un admin doit le
          rattacher (back-office <code>/admin</code>), puis rechargez.
        </p>
        {admin && (
          <Link
            href="/admin"
            className="mt-4 inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
          >
            Back-office admin →
          </Link>
        )}
        <div className="mt-4">
          <SignOut />
        </div>
      </main>
    );
  }

  const { data: docs } = await supabase
    .from("document")
    .select("id, short_code, holder_name, title, status, issue_mode, signed, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  // PostgREST renvoie un objet pour un embed to-one ; le typage sans types
  // générés l'infère parfois comme tableau → normalisation défensive.
  const inst = profile.institution as unknown as
    | { name: string }
    | { name: string }[]
    | null;
  const institutionName = Array.isArray(inst)
    ? (inst[0]?.name ?? "—")
    : (inst?.name ?? "—");

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">{institutionName}</h1>
          <p className="text-sm text-neutral-500">
            {profile.full_name ?? user.email} · {profile.role}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {admin && (
            <Link href="/admin" className="text-sm text-neutral-500 underline">
              Admin
            </Link>
          )}
          <SignOut />
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-400">
          Documents ({docs?.length ?? 0})
        </h2>
        <Link
          href="/dashboard/importer"
          className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-700"
        >
          + Enregistrer un document
        </Link>
      </div>

      <div className="mt-3 divide-y divide-neutral-200 rounded-lg border border-neutral-200">
        {(docs ?? []).map((d) => (
          <div key={d.id} className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="font-medium">{d.holder_name}</p>
              <p className="text-xs text-neutral-500">
                {d.title} · <span className="font-mono">{d.short_code}</span>
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              {d.signed && <span title="Signé numériquement">✓</span>}
              <StatusPill status={d.status} />
              {d.status === "draft" ? (
                <Link
                  href={`/dashboard/importer/${d.id}`}
                  className="underline text-amber-700"
                >
                  revoir
                </Link>
              ) : (
                <Link
                  href={`/verifier/${d.short_code}`}
                  className="underline text-neutral-500"
                >
                  vérifier
                </Link>
              )}
            </div>
          </div>
        ))}
        {(!docs || docs.length === 0) && (
          <p className="px-4 py-6 text-center text-sm text-neutral-400">
            Aucun document. Le pipeline d&apos;émission arrive (Phase 2–4).
          </p>
        )}
      </div>
    </main>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    draft: "bg-amber-100 text-amber-700",
    valid: "bg-emerald-100 text-emerald-700",
    revoked: "bg-red-100 text-red-700",
    expired: "bg-neutral-200 text-neutral-600",
  };
  return (
    <span className={`rounded px-2 py-0.5 ${map[status] ?? "bg-neutral-100"}`}>
      {status}
    </span>
  );
}

function SignOut() {
  async function signOut() {
    "use server";
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/login");
  }
  return (
    <form action={signOut}>
      <button className="text-xs text-neutral-500 underline">Déconnexion</button>
    </form>
  );
}
