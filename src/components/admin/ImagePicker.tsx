"use client";
import { useRef, useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { fetchProductMeta } from "@/app/admin/meta-action";
import { inputCls } from "./kit";

/** Upload to Supabase Storage (manual upload is the reliable path) or read public Open Graph data from a pasted URL. */
export function ImagePicker({ initial, nameField = "main_image_url" }: { initial?: string | null; nameField?: string }) {
  const [url, setUrl] = useState(initial ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  async function upload(f: File) {
    setBusy(true); setMsg(null);
    const ext = f.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `products/${crypto.randomUUID()}.${ext}`;
    const sb = browserClient();
    const { error } = await sb.storage.from("product-media").upload(path, f, { contentType: f.type, upsert: false });
    if (error) setMsg(`Upload failed: ${error.message}`);
    else { setUrl(sb.storage.from("product-media").getPublicUrl(path).data.publicUrl); setMsg("Uploaded."); }
    setBusy(false);
  }
  return (
    <div className="space-y-2">
      <input type="hidden" name={nameField} value={url} />
      <div className="flex items-start gap-3">
        <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-paper-2 text-[11px] text-muted">
          {url ? <img src={url} alt="Preview" className="h-full w-full object-cover" /> : "No image"}
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => file.current?.click()} className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-medium hover:border-ink disabled:opacity-60">{busy ? "Uploading…" : "Upload image"}</button>
            {url && <button type="button" onClick={() => setUrl("")} className="text-xs text-muted hover:text-ink">Remove</button>}
          </div>
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="…or paste an image URL you have rights to use" className={inputCls} />
        </div>
      </div>
      {msg && <p className="text-xs text-ink-2" aria-live="polite">{msg}</p>}
    </div>
  );
}

export function MetaFetcher({ onFill }: { onFill: (m: { title?: string; description?: string; image?: string }) => void }) {
  const [url, setUrl] = useState(""); const [msg, setMsg] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-2 rounded-xl border border-dashed border-line p-3">
      <p className="text-xs font-medium">Fill from a product page (public metadata only)</p>
      <div className="flex gap-2">
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://brand-site.com/product" className={inputCls} />
        <button type="button" disabled={busy || !url} onClick={async () => { setBusy(true); const r = await fetchProductMeta(url); setBusy(false); if (!r.ok) setMsg(r.message); else { onFill(r.meta); setMsg(r.missing.length ? `Retrieved what was available. Missing: ${r.missing.join(", ")}.` : "Retrieved title, description and image. Review before saving."); } }} className="shrink-0 rounded-lg bg-ink px-3 py-2 text-xs font-medium text-paper disabled:opacity-50">{busy ? "Reading…" : "Fetch"}</button>
      </div>
      {msg && <p className="text-xs text-ink-2" aria-live="polite">{msg}</p>}
    </div>
  );
}
