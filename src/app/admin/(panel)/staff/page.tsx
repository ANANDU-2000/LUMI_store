import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { ActionButton, ActionForm, Badge, Card, Field, PageHead, Pending, inputCls } from "@/components/admin/kit";
import { inviteStaff, updateStaff } from "../../actions";

export default async function Staff() {
  const s = (await getSession())!;
  const db = await createClient();
  const { data: people } = await db.from("profiles").select("*").order("created_at");
  const owner = can(s.role, "staff.manage");
  return (<>
    <PageHead title="Staff" sub="Roles are enforced by the database, not just by hidden buttons." />
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="overflow-x-auto rounded-2xl border border-line bg-white"><table className="w-full min-w-[560px] text-left text-sm"><thead className="border-b border-line text-xs text-muted"><tr><th className="p-3">Person</th><th>Role</th><th>Last login</th><th>Joined</th><th /></tr></thead><tbody>
        {people?.map((p) => <tr key={p.id} className="border-b border-line/60 last:border-0"><td className="p-3">{p.email}{!p.active && <span className="ml-2"><Badge value="hidden" /></span>}</td><td className="capitalize">{p.role}</td><td className="text-xs text-muted">{p.last_login_at ? new Date(p.last_login_at).toLocaleString("en-GB") : "never"}</td><td className="text-xs text-muted">{new Date(p.created_at).toLocaleDateString("en-GB")}</td>
          <td className="space-x-3 pr-3 text-right">{owner && p.id !== s.id && <>{["admin", "editor", "viewer"].filter((r) => r !== p.role).map((r) => <ActionButton key={r} run={() => updateStaff(p.id, { role: r as any })}>→ {r}</ActionButton>)}<ActionButton run={() => updateStaff(p.id, { active: !p.active })} className={p.active ? "text-ember" : ""}>{p.active ? "Deactivate" : "Activate"}</ActionButton></>}</td></tr>)}</tbody></table></div>
      {owner ? <Card title="Invite staff"><ActionForm action={inviteStaff} submit="Send invitation"><Field label="Email"><input type="email" name="email" required className={inputCls} /></Field><Field label="Role"><select name="role" className={inputCls}><option value="editor">Editor</option><option value="admin">Admin</option><option value="viewer">Viewer</option></select></Field></ActionForm></Card> : <Pending>Only the owner can manage staff.</Pending>}
    </div>
  </>);
}
