import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { can, type Permission, type Role } from "@/lib/rbac";
import { isSupabaseConfigured } from "@/lib/utils";

export interface Session { id: string; email: string; fullName: string | null; role: Role }

export async function getSession(): Promise<Session | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("id,email,full_name,role,active").eq("id", user.id).maybeSingle();
  if (!profile || !profile.active) return null;
  return { id: profile.id, email: profile.email, fullName: profile.full_name, role: profile.role as Role };
}

/** Server-side gate. Hiding buttons is never the security boundary: every action calls this. */
export async function requirePermission(perm: Permission): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/admin/login");
  if (!can(s.role, perm)) throw new Error("Forbidden: your role cannot do this.");
  return s;
}

export async function audit(actorId: string | null, action: string, entity?: string, entityId?: string, detail?: unknown) {
  const db = adminClient();
  if (!db) return;
  await db.from("audit_logs").insert({ actor_id: actorId, action, entity, entity_id: entityId, detail: detail ?? null });
}
