// Page d'accueil MUHURI : landing public.
//  - Vérificateurs : vérifier un document (sans compte).
//  - Institutions : demander l'accès (onboarding KYB) — pas d'auto-inscription libre.
import Link from "next/link";
import { redirect } from "next/navigation";

export default function Home() {
  async function verify(formData: FormData) {
    "use server";
    const code = String(formData.get("code") ?? "").trim();
    if (code) redirect(`/verifier/${encodeURIComponent(code)}`);
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Barre de navigation */}
      <header className="flex items-center justify-between px-6 py-4">
        <span className="text-lg font-bold tracking-tight">MUHURI</span>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/institutions" className="text-neutral-600 hover:text-neutral-900">
            Institutions
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-neutral-300 px-3 py-1.5 hover:border-neutral-900"
          >
            Connexion
          </Link>
        </nav>
      </header>

      {/* Hero + vérification */}
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
        <section className="text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Vérifiez l&apos;authenticité d&apos;un document en un scan
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-neutral-600">
            MUHURI est le registre de vérification des diplômes, attestations et
            certificats en République Démocratique du Congo.
          </p>
        </section>

        <form action={verify} className="mx-auto mt-8 flex max-w-md flex-col gap-3">
          <label htmlFor="code" className="text-sm font-medium">
            Entrez le code du document
          </label>
          <input
            id="code"
            name="code"
            autoComplete="off"
            placeholder="MUH-XXXX-XXXX"
            className="rounded-lg border border-neutral-300 px-4 py-3 text-lg uppercase tracking-wider outline-none focus:border-neutral-900"
          />
          <button
            type="submit"
            className="rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700"
          >
            Vérifier
          </button>
          <p className="text-center text-sm text-neutral-500">
            Scannez le QR code du document, ou saisissez son code.
          </p>
        </form>

        {/* Comment ça marche */}
        <section className="mt-16">
          <h2 className="text-center text-sm font-semibold uppercase tracking-wide text-neutral-400">
            Comment ça marche
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Step n="1" title="Scannez ou saisissez">
              Le QR code ou le code court imprimé sur le document.
            </Step>
            <Step n="2" title="Consultez le registre">
              Nom, intitulé, institution, date et photo du titulaire.
            </Step>
            <Step n="3" title="Comparez">
              Confrontez les données et la photo au document et à son porteur.
            </Step>
          </div>
        </section>

        {/* Deux publics */}
        <section className="mt-16 grid gap-4 sm:grid-cols-2">
          <Card title="Vérificateurs">
            <p className="text-sm text-neutral-600">
              Employeurs, banques, ambassades, particuliers : vérifiez gratuitement,
              sans compte. Saisissez simplement le code ci-dessus.
            </p>
          </Card>
          <Card title="Institutions émettrices">
            <p className="text-sm text-neutral-600">
              Universités, écoles, ONG, Églises : émettez des documents infalsifiables.
              L&apos;accès est validé manuellement (KYB) — gage de confiance.
            </p>
            <Link
              href="/institutions"
              className="mt-3 inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
            >
              Demander l&apos;accès →
            </Link>
          </Card>
        </section>

        {/* Confiance */}
        <section className="mt-16 rounded-xl bg-neutral-50 p-6 text-center">
          <p className="text-sm text-neutral-600">
            Chaque document est estampillé d&apos;un identifiant unique et d&apos;une
            empreinte SHA-256 ; seules les institutions vérifiées peuvent émettre. Le
            QR seul ne prouve rien — utilisez toujours le site officiel MUHURI.
          </p>
        </section>
      </main>

      <footer className="border-t border-neutral-200 px-6 py-6 text-center text-xs text-neutral-400">
        MUHURI — Vérification de documents · République Démocratique du Congo
      </footer>
    </div>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-neutral-200 p-4">
      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-900 text-sm font-medium text-white">
        {n}
      </div>
      <p className="mt-2 font-medium">{title}</p>
      <p className="mt-1 text-sm text-neutral-500">{children}</p>
    </div>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-neutral-200 p-5">
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-2">{children}</div>
    </div>
  );
}
