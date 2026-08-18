// Page publique de vérification (SSR, ultra-légère).
// 3 états : valide / révoqué / introuvable. Affiche les données canoniques
// + photo pour comparaison visuelle par le vérificateur.
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { HashCheck } from "./hash-check";

type VerifyRow = {
  found: boolean;
  status: "valid" | "revoked" | "expired";
  holder_name: string;
  title: string;
  issue_date: string | null;
  holder_photo_url: string | null;
  institution_name: string;
  signed: boolean;
};

export default async function VerifierPage({
  params,
}: {
  params: Promise<{ lookup: string }>;
}) {
  const { lookup } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("verify_document", {
    p_lookup: decodeURIComponent(lookup),
  });
  const doc = (data as VerifyRow[] | null)?.[0];

  // ── État : introuvable ──
  if (!doc) {
    return (
      <Shell>
        <Banner tone="neutral" label="Document introuvable" />
        <p className="text-sm text-neutral-600">
          Aucun document ne correspond à ce code. Vérifiez la saisie, et
          assurez-vous d&apos;utiliser le site officiel MUHURI.
        </p>
      </Shell>
    );
  }

  // ── État : révoqué / expiré ──
  if (doc.status !== "valid") {
    return (
      <Shell>
        <Banner
          tone="danger"
          label={doc.status === "revoked" ? "Document RÉVOQUÉ" : "Document EXPIRÉ"}
        />
        <Canonical doc={doc} />
        <p className="text-sm text-red-700">
          Ce document a été {doc.status === "revoked" ? "révoqué" : "expiré"} par
          l&apos;institution émettrice et n&apos;est plus valable.
        </p>
        <HashCheck lookup={decodeURIComponent(lookup)} />
      </Shell>
    );
  }

  // ── État : valide ──
  return (
    <Shell>
      <Banner tone="success" label="Document authentique" />
      <Canonical doc={doc} />
      {doc.signed && (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          ✓ Signé numériquement — intégrité vérifiable
        </p>
      )}
      <p className="text-xs text-neutral-500">
        Comparez la photo et les informations ci-dessus avec le document et son
        porteur. MUHURI confirme l&apos;enregistrement ; la comparaison visuelle
        vous revient.
      </p>
      <HashCheck lookup={decodeURIComponent(lookup)} />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-5 px-6 py-10">
      <Link href="/" className="text-lg font-bold tracking-tight">
        MUHURI
      </Link>
      {children}
    </main>
  );
}

function Banner({
  tone,
  label,
}: {
  tone: "success" | "danger" | "neutral";
  label: string;
}) {
  const styles = {
    success: "bg-emerald-600 text-white",
    danger: "bg-red-600 text-white",
    neutral: "bg-neutral-200 text-neutral-700",
  }[tone];
  return (
    <div className={`rounded-lg px-4 py-4 text-center text-lg font-semibold ${styles}`}>
      {label}
    </div>
  );
}

function Canonical({ doc }: { doc: VerifyRow }) {
  return (
    <div className="flex gap-4 rounded-lg border border-neutral-200 p-4">
      {doc.holder_photo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={doc.holder_photo_url}
          alt="Photo du titulaire"
          className="h-24 w-20 shrink-0 rounded object-cover"
        />
      ) : (
        <div className="flex h-24 w-20 shrink-0 items-center justify-center rounded bg-neutral-100 text-xs text-neutral-400">
          sans photo
        </div>
      )}
      <dl className="flex flex-col gap-1 text-sm">
        <Field label="Titulaire" value={doc.holder_name} />
        <Field label="Intitulé" value={doc.title} />
        <Field label="Institution" value={doc.institution_name} />
        {doc.issue_date && <Field label="Délivré le" value={doc.issue_date} />}
      </dl>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-neutral-400">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
