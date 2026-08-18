// Accueil MUHURI : point d'entrée public de vérification.
import Link from "next/link";
import { redirect } from "next/navigation";

export default function Home() {
  async function verify(formData: FormData) {
    "use server";
    const code = String(formData.get("code") ?? "").trim();
    if (code) redirect(`/verifier/${encodeURIComponent(code)}`);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-8 px-6 py-12">
      <header className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">MUHURI</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Vérification d&apos;authenticité des documents — République Démocratique du Congo
        </p>
      </header>

      <form action={verify} className="flex flex-col gap-3">
        <label htmlFor="code" className="text-sm font-medium">
          Entrez le code du document (ex. MUH-7K2P-9QX4)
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
      </form>

      <p className="text-center text-sm text-neutral-500">
        Scannez le QR code du document, ou saisissez son code ci-dessus.
      </p>

      <footer className="mt-8 border-t border-neutral-200 pt-6 text-center text-xs text-neutral-400">
        <Link href="/login" className="underline hover:text-neutral-600">
          Espace institution émettrice
        </Link>
      </footer>
    </main>
  );
}
