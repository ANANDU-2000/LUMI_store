import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { PageHead, Pending } from "@/components/admin/kit";

export default async function Audit() {
  const s = (await getSession())!;
  if (!can(s.role, "audit.read")) return <><PageHead title="Audit log" /><Pending>Only the owner can read the audit log.</Pending></>;
  const db = await createClient();
  const [{ data: logs }, { data: runs }] = await Promise.all([db.from("audit_logs").select("*, profiles(email)").order("created_at", { ascending: false }).limit(200), db.from("workflow_runs").select("*").order("started_at", { ascending: false }).limit(30)]);
  return (<>
    <PageHead title="Audit log" sub="Every change by staff, newest first." />
    <div className="overflow-x-auto rounded-2xl border border-line bg-white"><table className="w-full min-w-[600px] text-left text-sm"><thead className="border-b border-line text-xs text-muted"><tr><th className="p-3">When</th><th>Who</th><th>Action</th><th>Entity</th></tr></thead><tbody>
      {logs?.map((l: any) => <tr key={l.id} className="border-b border-line/60 last:border-0"><td className="p-3 text-xs text-muted">{new Date(l.created_at).toLocaleString("en-GB")}</td><td>{l.profiles?.email ?? "system"}</td><td>{l.action}</td><td className="text-xs text-muted">{l.entity} {l.entity_id?.slice(0, 8)}</td></tr>)}
      {!logs?.length && <tr><td colSpan={4} className="p-8 text-center text-muted">No activity yet.</td></tr>}</tbody></table></div>
    <h2 className="mb-3 mt-10 font-display text-2xl">Automation runs</h2>
    <div className="overflow-x-auto rounded-2xl border border-line bg-white"><table className="w-full text-left text-sm"><thead className="border-b border-line text-xs text-muted"><tr><th className="p-3">Workflow</th><th>Status</th><th>Attempts</th><th>Started</th><th>Finished</th><th>Error</th></tr></thead><tbody>
      {runs?.map((r) => <tr key={r.id} className="border-b border-line/60 last:border-0"><td className="p-3">{r.workflow}</td><td>{r.status}</td><td>{r.attempts}</td><td className="text-xs text-muted">{new Date(r.started_at).toLocaleString("en-GB")}</td><td className="text-xs text-muted">{r.finished_at ? new Date(r.finished_at).toLocaleString("en-GB") : "—"}</td><td className="text-xs text-ember">{r.error}</td></tr>)}
      {!runs?.length && <tr><td colSpan={6} className="p-8 text-center text-muted">No scheduled runs recorded yet.</td></tr>}</tbody></table></div>
  </>);
}
