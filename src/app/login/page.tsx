"use client";

// Connexion / inscription de l'émetteur (institution).
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);

    const supabase = createClient();
    const fn =
      mode === "signin"
        ? supabase.auth.signInWithPassword({ email, password })
        : supabase.auth.signUp({ email, password });
    const { error } = await fn;

    setLoading(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    if (mode === "signup") {
      setMsg(
        "Compte créé. Reliez-le à une institution (voir supabase/seed.sql), puis connectez-vous.",
      );
      setMode("signin");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
      <Link href="/" className="text-center text-2xl font-bold tracking-tight">
        MUHURI
      </Link>
      <h1 className="text-center text-sm text-neutral-500">
        {mode === "signin" ? "Connexion émetteur" : "Créer un compte émetteur"}
      </h1>

      <form onSubmit={submit} className="flex flex-col gap-3">
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-lg border border-neutral-300 px-4 py-3 outline-none focus:border-neutral-900"
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-lg border border-neutral-300 px-4 py-3 outline-none focus:border-neutral-900"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
        >
          {loading ? "…" : mode === "signin" ? "Se connecter" : "S'inscrire"}
        </button>
      </form>

      {msg && <p className="text-center text-sm text-red-600">{msg}</p>}

      <button
        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
        className="text-center text-xs text-neutral-500 underline"
      >
        {mode === "signin"
          ? "Pas de compte ? En créer un"
          : "Déjà un compte ? Se connecter"}
      </button>

      <p className="text-center text-xs text-neutral-400">
        Votre institution n&apos;est pas encore autorisée ?{" "}
        <Link href="/institutions" className="underline">
          Demander l&apos;accès
        </Link>
      </p>
    </main>
  );
}
