import { createClient } from "@/lib/supabase/server";
import { Badge, Card, ActionForm, Field, PageHead, inputCls } from "@/components/admin/kit";
import { saveArticle } from "../../actions";

export default async function Articles({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const db = await createClient();
  const { data } = await db.from("articles").select("*").order("updated_at", { ascending: false });
  const cur = data?.find((a) => a.id === edit);
  return (<>
    <PageHead title="Articles & gift guides" sub="Write plain text. Paragraphs are separated by blank lines." />
    <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
      <ul className="space-y-2">{data?.map((a) => <li key={a.id} className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-sm"><a href={`/admin/articles?edit=${a.id}`} className="font-medium hover:underline">{a.title}</a><span className="flex gap-2"><Badge value={a.kind === "gift_guide" ? "gift guide" : "article"} /><Badge value={a.status} /></span></li>)}{!data?.length && <li className="text-sm text-muted">Nothing written yet.</li>}</ul>
      <Card title={cur ? "Edit article" : "New article"}>
        <ActionForm action={saveArticle} key={cur?.id ?? "new"}>
          {cur && <input type="hidden" name="id" value={cur.id} />}
          <Field label="Title"><input name="title" required defaultValue={cur?.title} className={inputCls} /></Field>
          <Field label="Slug"><input name="slug" defaultValue={cur?.slug} className={inputCls} /></Field>
          <Field label="Type"><select name="kind" defaultValue={cur?.kind ?? "article"} className={inputCls}><option value="article">Article</option><option value="gift_guide">Gift guide</option></select></Field>
          <Field label="Excerpt"><textarea name="excerpt" rows={2} defaultValue={cur?.excerpt ?? ""} className={inputCls} /></Field>
          <Field label="Body"><textarea name="body" rows={10} defaultValue={cur?.body ?? ""} className={inputCls} /></Field>
          <Field label="Status"><select name="status" defaultValue={cur?.status ?? "draft"} className={inputCls}><option value="draft">Draft</option><option value="published">Published (admins)</option></select></Field>
        </ActionForm>
      </Card>
    </div>
  </>);
}
