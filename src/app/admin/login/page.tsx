import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { ActionForm, Field, inputCls, Pending } from "@/components/admin/kit";
import { bootstrapOwner, signIn } from "../actions";
import { getSession } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/utils";

export const metadata = { title: "Admin sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Login() {
  if (await getSession()) redirect("/admin");
  const configured = isSupabaseConfigured();
  const db = adminClient();
  const empty = db ? ((await db.from("profiles").select("id", { count: "exact", head: true })).count ?? 0) === 0 : false;
  return (
    <div className="grid min-h-screen place-items-center bg-paper px-5">
      <div className="w-full max-w-sm">
        <Logo animate className="mb-8" />
        {!configured ? (
          <Pending>Supabase is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see README, “Supabase setup”).</Pending>
        ) : empty ? (
          <div className="rounded-2xl border border-line bg-white p-6">
            <h1 className="font-display text-2xl">Create the owner account</h1>
            <p className="mb-4 mt-1 text-sm text-ink-2">No staff exist yet. This one-time form creates the owner.</p>
            <ActionForm action={bootstrapOwner} submit="Create owner">
              <Field label="Email"><input name="email" type="email" required className={inputCls} /></Field>
              <Field label="Password" hint="At least 10 characters"><input name="password" type="password" required minLength={10} className={inputCls} /></Field>
            </ActionForm>
          </div>
        ) : (
          <div className="rounded-2xl border border-line bg-white p-6">
            <h1 className="font-display text-2xl">Staff sign in</h1>
            <ActionForm action={signIn} submit="Sign in" className="mt-4">
              <Field label="Email"><input name="email" type="email" required autoComplete="email" className={inputCls} /></Field>
              <Field label="Password"><input name="password" type="password" required autoComplete="current-password" className={inputCls} /></Field>
            </ActionForm>
          </div>
        )}
      </div>
    </div>
  );
}
