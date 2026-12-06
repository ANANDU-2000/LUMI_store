"use client";
import { useActionState } from "react";
import { Card, Field, Notice, inputCls } from "@/components/admin/kit";
import { runAi, type ActionState } from "../../actions";

export function Assistant({ products, kinds, canGenerate }: { products: { id: string; name: string }[]; kinds: string[]; canGenerate: boolean }) {
  const [state, run, pending] = useActionState<ActionState, FormData>(runAi, null);
  return (
    <Card title="Generate content">
      <form action={run} className="space-y-4">
        <Field label="Product"><select name="product_id" required className={inputCls}><option value="">Choose…</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Content"><select name="kind" className={inputCls}>{kinds.map((k) => <option key={k} value={k}>{k.replace(/_/g, " ")}</option>)}</select></Field>
          <Field label="Platform"><select name="platform" className={inputCls}><option value="">Not platform-specific</option><option>Instagram</option><option>Facebook</option><option>Pinterest</option></select></Field>
          <Field label="Market"><select name="market" className={inputCls}><option value="IN">India</option><option value="US">United States</option></select></Field>
          <Field label="Language"><select name="language" className={inputCls}><option>English</option></select></Field>
        </div>
        <Field label="Tone"><select name="tone" className={inputCls}><option>friendly and clear</option><option>premium and calm</option><option>playful</option><option>practical and direct</option></select></Field>
        <button disabled={!canGenerate || pending} className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-paper hover:bg-amber-deep disabled:opacity-50">{pending ? "Generating…" : "Generate draft"}</button>
        <Notice state={state} />
      </form>
      {state?.ok && state.data && <div className="mt-4"><Field label="Draft (edit freely, copy where you need it)"><textarea defaultValue={state.data} key={state.data} rows={10} className={inputCls} /></Field><p className="mt-1 text-[11px] text-muted">Check every claim against the product facts before using it.</p></div>}
    </Card>
  );
}
