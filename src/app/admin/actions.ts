"use server";

// Actions du back-office admin (service-role). Chaque action re-vérifie l'admin.
import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";

function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "institution"
  );
}

/** Approuve une demande : crée l'institution (validée) + marque la demande. */
export async function approveRequest(formData: FormData) {
  if (!(await getAdminUser())) return;
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!id || !name) return;

  const db = createAdminClient();
  const suffix = Math.random().toString(36).slice(2, 6);
  await db
    .from("institution")
    .insert({ name, slug: `${slugify(name)}-${suffix}`, kyb_status: "approved" });
  await db.from("access_request").update({ status: "approved" }).eq("id", id);
  revalidatePath("/admin");
}

/** Rejette une demande. */
export async function rejectRequest(formData: FormData) {
  if (!(await getAdminUser())) return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const db = createAdminClient();
  await db.from("access_request").update({ status: "rejected" }).eq("id", id);
  revalidatePath("/admin");
}

export type LinkState = { ok: boolean; message: string } | null;

/** Rattache un émetteur (compte existant, par email) à une institution. */
export async function linkIssuer(
  _prev: LinkState,
  formData: FormData,
): Promise<LinkState> {
  if (!(await getAdminUser())) return { ok: false, message: "Non autorisé." };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const institution_id = String(formData.get("institution_id") ?? "");
  if (!email || !institution_id) {
    return { ok: false, message: "Email et institution requis." };
  }

  const db = createAdminClient();
  const { data, error } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) return { ok: false, message: error.message };

  const u = data.users.find((x) => x.email?.toLowerCase() === email);
  if (!u) {
    return {
      ok: false,
      message:
        "Aucun compte avec cet email. L'émetteur doit d'abord créer un compte sur /login.",
    };
  }

  const { error: e2 } = await db
    .from("app_user")
    .upsert({ id: u.id, institution_id, role: "admin" }, { onConflict: "id" });
  if (e2) return { ok: false, message: e2.message };

  revalidatePath("/admin");
  return { ok: true, message: `Émetteur ${email} rattaché ✓` };
}
