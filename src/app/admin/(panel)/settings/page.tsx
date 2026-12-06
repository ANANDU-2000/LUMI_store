import { createClient } from "@/lib/supabase/server";
import { aiConfig } from "@/lib/gemini";
import { Card, PageHead, Badge } from "@/components/admin/kit";
import { SITE_URL } from "@/lib/utils";

const Row = ({ k, v, state }: { k: string; v: string; state: string }) => <li className="flex items-start justify-between gap-4 border-b border-line/60 py-3 text-sm last:border-0"><div><p className="font-medium">{k}</p><p className="text-xs text-ink-2">{v}</p></div><Badge value={state} /></li>;

export default async function Settings() {
  const db = await createClient();
  const { data: sources } = await db.from("affiliate_sources").select("name,status,tracking_id,api_status");
  const ai = aiConfig();
  const amz = (m: string) => sources?.find((s) => s.name.includes("Amazon") && s.name.includes(m));
  return (<>
    <PageHead title="Setup & integrations" sub="Honest status of every integration. Nothing is shown as connected unless it is." />
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Integration status"><ul>
        <Row k="Database & auth (Supabase)" v="You are signed in, so this works." state="ok" />
        <Row k="Gemini" v={ai.keyPresent ? `Key present. Model ${ai.model}, ${ai.dailyLimit}/day app limit.` : "GEMINI_API_KEY missing."} state={ai.keyPresent ? "ok" : "pending"} />
        <Row k="Amazon Associates India" v={amz("India")?.tracking_id ? `Tracking ID ${amz("India")?.tracking_id}` : "No tracking ID entered. Apply after the site is live."} state={amz("India")?.status ?? "pending"} />
        <Row k="Amazon Associates US" v={amz("US")?.tracking_id ? `Tracking ID ${amz("US")?.tracking_id}` : "No tracking ID entered."} state={amz("US")?.status ?? "pending"} />
        <Row k="Flipkart affiliate" v="Verify the program is accepting publishers. Manual links and CSV reporting until then." state={sources?.find((s) => s.name.includes("Flipkart"))?.status ?? "pending"} />
        <Row k="Instagram / Facebook / Pinterest APIs" v="Need official OAuth apps. Manual publishing works now." state="pending" />
      </ul></Card>
      <Card title="Amazon Associates checklist"><ol className="list-decimal space-y-2 pl-5 text-sm text-ink-2">
        <li>Your live site URL: <b>{SITE_URL}</b> (must be public and have real content before applying).</li>
        <li>Publish at least several genuine product pages and the legal pages (privacy, disclosure).</li>
        <li>Apply at the Associates site for your market (India and US are separate accounts).</li>
        <li>Describe how you will drive traffic (search, Pinterest, Instagram) truthfully.</li>
        <li>After approval, enter the Tracking ID under Affiliate, and tag your links.</li>
        <li>Complete qualifying sales within the program’s window or the account can close.</li>
        <li>Product Advertising API access is granted only after qualifying sales. Do not mark it configured until then.</li></ol></Card>
      <Card title="Scheduled jobs"><p className="text-sm text-ink-2">A daily Vercel Cron calls <code>/api/cron/daily</code>, protected by <code>CRON_SECRET</code>. It checks affiliate links, flags price verification, publishes scheduled products and records each run in the audit log.</p></Card>
    </div>
  </>);
}
