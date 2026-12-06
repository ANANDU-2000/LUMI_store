"use client";
import { useActionState, useTransition } from "react";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/app/admin/actions";

export const inputCls = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-ink";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

export function Notice({ state }: { state: ActionState }) {
  if (!state) return null;
  return <p role="status" className={cn("rounded-lg px-3 py-2 text-sm", state.ok ? "bg-sage/10 text-sage" : "bg-ember/10 text-ember")}>{state.message}</p>;
}

export function ActionForm({ action, children, submit = "Save", className }: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>; children: React.ReactNode; submit?: string; className?: string;
}) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form action={run} className={cn("space-y-4", className)}>
      {children}
      <div className="flex items-center gap-3">
        <button disabled={pending} className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-amber-deep disabled:opacity-60">{pending ? "Working…" : submit}</button>
        <Notice state={state} />
      </div>
    </form>
  );
}

export function ActionButton({ run, children, confirm, className }: { run: () => Promise<unknown>; children: React.ReactNode; confirm?: string; className?: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} className={cn("text-xs font-medium underline-offset-4 hover:underline disabled:opacity-50", className)}
      onClick={() => { if (confirm && !window.confirm(confirm)) return; start(async () => { try { await run(); } catch (e) { window.alert((e as Error).message); } }); }}>
      {pending ? "…" : children}
    </button>
  );
}

const tone: Record<string, string> = {
  published: "bg-sage/15 text-sage", approved: "bg-sage/10 text-sage", scheduled: "bg-amber/20 text-amber-deep",
  draft: "bg-paper-2 text-ink-2", research: "bg-paper-2 text-ink-2", ready_for_review: "bg-amber/20 text-amber-deep",
  hidden: "bg-paper-2 text-muted", archived: "bg-paper-2 text-muted",
  broken_affiliate_link: "bg-ember/15 text-ember", price_verification_required: "bg-ember/10 text-ember",
  failed: "bg-ember/15 text-ember", retry_required: "bg-ember/10 text-ember", ok: "bg-sage/15 text-sage", broken: "bg-ember/15 text-ember",
};
export function Badge({ value }: { value: string }) {
  return <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize", tone[value] ?? "bg-paper-2 text-ink-2")}>{value.replace(/_/g, " ")}</span>;
}

export function Card({ title, children, action }: { title?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      {(title || action) && <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">{title}</h2>{action}</div>}
      {children}
    </section>
  );
}

export function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl">{value}</p>
      {note && <p className="mt-1 text-[11px] text-muted">{note}</p>}
    </div>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="font-display text-3xl">{title}</h1>{sub && <p className="mt-1 text-sm text-ink-2">{sub}</p>}</div>
      {children}
    </div>
  );
}

export function Pending({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line bg-paper px-4 py-3 text-sm text-ink-2">{children}</p>;
}
