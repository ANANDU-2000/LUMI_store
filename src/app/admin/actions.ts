"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { audit, getSession, requirePermission } from "@/lib/auth";
import { canSetProductStatus, type Role } from "@/lib/rbac";
import { slugify } from "@/lib/utils";
import { generate, CONTENT_KINDS, type ContentKind } from "@/lib/gemini";
import { formatPrice } from "@/lib/utils";

export type ActionState = { ok: boolean; message: string; data?: string } | null;
const fail = (message: string): ActionState => ({ ok: false, message });
const done = (message: string, data?: string): ActionState => ({ ok: true, message, data });
const lines = (s: string | null | undefined) => (s ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
const text = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");
const nul = (v: FormDataEntryValue | null) => text(v) || null;
const num = (v: FormDataEntryValue | null) => { const t = text(v); return t === "" ? null : Number(t); };

/* ───────── auth ───────── */
export async function signIn(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = text(fd.get("email")), password = text(fd.get("password"));
  if (!email || !password) return fail("Enter your email and password.");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return fail("Sign-in failed. Check your details.");
  const db = adminClient();
  const { data: prof } = await supabase.from("profiles").select("active").eq("id", data.user.id).maybeSingle();
  if (!prof?.active) { await supabase.auth.signOut(); return fail("This account is not active. Ask the owner to activate it."); }
  await db?.from("profiles").update({ last_login_at: new Date().toISOString() }).eq("id", data.user.id);
  await db?.from("staff_activity").insert({ user_id: data.user.id, action: "login" });
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

/** Works only while no profile exists. Creates the first owner. */
export async function bootstrapOwner(_: ActionState, fd: FormData): Promise<ActionState> {
  const db = adminClient();
  if (!db) return fail("SUPABASE_SERVICE_ROLE_KEY is not configured on the server.");
  const { count } = await db.from("profiles").select("id", { count: "exact", head: true });
  if ((count ?? 0) > 0) return fail("An owner already exists. Sign in instead.");
  const parsed = z.object({ email: z.string().email(), password: z.string().min(10, "Use at least 10 characters.") }).safeParse({ email: text(fd.get("email")), password: text(fd.get("password")) });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { error } = await db.auth.admin.createUser({ email: parsed.data.email, password: parsed.data.password, email_confirm: true });
  if (error) return fail(error.message);
  return done("Owner account created. You can sign in now.");
}

/* ───────── products ───────── */
const productSchema = z.object({
  name: z.string().min(2, "Name is required").max(160),
  slug: z.string().max(100).optional(),
  status: z.enum(["research", "draft", "ready_for_review", "approved", "scheduled", "published", "hidden", "archived", "broken_affiliate_link", "price_verification_required"]),
});

export async function saveProduct(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requirePermission("products.edit");
  const id = nul(fd.get("id"));
  const parsed = productSchema.safeParse({ name: text(fd.get("name")), slug: text(fd.get("slug")), status: text(fd.get("status")) || "draft" });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  if (!canSetProductStatus(s.role, parsed.data.status)) return fail("Your role cannot set that status. Ask an admin to approve or publish.");
  const price = num(fd.get("price"));
  const row = {
    name: parsed.data.name, slug: slugify(parsed.data.slug || parsed.data.name), status: parsed.data.status,
    short_description: nul(fd.get("short_description")), full_description: nul(fd.get("full_description")),
    main_image_url: nul(fd.get("main_image_url")), video_url: nul(fd.get("video_url")),
    category_id: nul(fd.get("category_id")), brand: nul(fd.get("brand")),
    benefits: lines(text(fd.get("benefits"))), limitations: lines(text(fd.get("limitations"))),
    pros: lines(text(fd.get("pros"))), cons: lines(text(fd.get("cons"))),
    target_audience: nul(fd.get("target_audience")), currency: nul(fd.get("currency")),
    original_retailer: nul(fd.get("original_retailer")), retailer_product_url: nul(fd.get("retailer_product_url")),
    affiliate_disclosure: nul(fd.get("affiliate_disclosure")),
    price, previous_price: num(fd.get("previous_price")),
    price_verified: price != null && fd.get("price_verified") === "on",
    last_verified_at: fd.get("price_verified") === "on" ? new Date().toISOString() : null,
    featured: fd.get("featured") === "on", trending: fd.get("trending") === "on",
    seo_title: nul(fd.get("seo_title")), seo_description: nul(fd.get("seo_description")),
    specifications: Object.fromEntries(lines(text(fd.get("specifications"))).map((l) => { const i = l.indexOf(":"); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : [l, ""]; })),
    country_availability: (["IN", "US"] as const).filter((m) => fd.get(`market_${m}`) === "on"),
    ...(parsed.data.status === "published" ? { published_at: new Date().toISOString() } : {}),
  };
  const supabase = await createClient();
  const q = id ? supabase.from("products").update(row).eq("id", id).select("id").single() : supabase.from("products").insert({ ...row, created_by: s.id }).select("id").single();
  const { data, error } = await q;
  if (error) return fail(error.code === "23505" ? "That URL slug is already used by another product." : error.message);
  await audit(s.id, id ? "product.update" : "product.create", "product", data.id, { status: row.status });
  revalidatePath("/admin/products"); revalidatePath("/", "layout");
  if (!id) redirect(`/admin/products/${data.id}`);
  return done("Saved.");
}

export async function setProductStatus(id: string, status: string) {
  const s = await requirePermission("products.edit");
  if (!canSetProductStatus(s.role, status)) throw new Error("Forbidden");
  const supabase = await createClient();
  const patch: Record<string, unknown> = { status };
  if (status === "published") patch.published_at = new Date().toISOString();
  const { error } = await supabase.from("products").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
  await audit(s.id, "product.status", "product", id, { status });
  revalidatePath("/admin/products"); revalidatePath("/", "layout");
}

export async function deleteProduct(id: string) {
  const s = await requirePermission("products.delete");
  const supabase = await createClient();
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await audit(s.id, "product.delete", "product", id);
  revalidatePath("/admin/products"); revalidatePath("/", "layout");
}

/* ───────── categories ───────── */
export async function saveCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requirePermission("categories.manage");
  const id = nul(fd.get("id")); const name = text(fd.get("name"));
  if (name.length < 2) return fail("Name is required.");
  const row = { name, slug: slugify(text(fd.get("slug")) || name), description: nul(fd.get("description")), parent_id: nul(fd.get("parent_id")), cover_image_url: nul(fd.get("cover_image_url")), icon: nul(fd.get("icon")), seo_title: nul(fd.get("seo_title")), seo_description: nul(fd.get("seo_description")), visible: fd.get("visible") === "on", featured: fd.get("featured") === "on" };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("categories").update(row).eq("id", id) : await supabase.from("categories").insert({ ...row, position: 999 });
  if (error) return fail(error.code === "23505" ? "That slug is already in use." : error.message);
  await audit(s.id, id ? "category.update" : "category.create", "category", id ?? row.slug);
  revalidatePath("/admin/categories"); revalidatePath("/", "layout");
  return done("Saved.");
}

export async function deleteCategory(id: string) {
  const s = await requirePermission("categories.manage");
  const supabase = await createClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await audit(s.id, "category.delete", "category", id);
  revalidatePath("/admin/categories"); revalidatePath("/", "layout");
}

export async function reorderCategories(ids: string[]) {
  await requirePermission("categories.manage");
  const supabase = await createClient();
  await Promise.all(ids.map((id, position) => supabase.from("categories").update({ position }).eq("id", id)));
  revalidatePath("/admin/categories"); revalidatePath("/", "layout");
}

/* ───────── homepage ───────── */
export async function saveSection(fd: FormData) {
  const s = await requirePermission("homepage.manage");
  const id = text(fd.get("id"));
  const supabase = await createClient();
  const { error } = await supabase.from("homepage_sections").update({
    title: text(fd.get("title")) || "Untitled", subtitle: nul(fd.get("subtitle")), enabled: fd.get("enabled") === "on",
    show_desktop: fd.get("show_desktop") === "on", show_mobile: fd.get("show_mobile") === "on", variant: text(fd.get("variant")) || "default",
  }).eq("id", id);
  if (error) throw new Error(error.message);
  await audit(s.id, "homepage.section", "homepage_section", id);
  revalidatePath("/admin/homepage"); revalidatePath("/");
}

export async function reorderSections(ids: string[]) {
  await requirePermission("homepage.manage");
  const supabase = await createClient();
  await Promise.all(ids.map((id, position) => supabase.from("homepage_sections").update({ position }).eq("id", id)));
  revalidatePath("/");
}

export async function setSectionProducts(sectionId: string, productIds: string[]) {
  const s = await requirePermission("homepage.manage");
  const supabase = await createClient();
  await supabase.from("homepage_products").delete().eq("section_id", sectionId);
  if (productIds.length) {
    const { error } = await supabase.from("homepage_products").insert(productIds.map((product_id, position) => ({ section_id: sectionId, product_id, position })));
    if (error) throw new Error(error.message);
  }
  await audit(s.id, "homepage.products", "homepage_section", sectionId, { count: productIds.length });
  revalidatePath("/admin/homepage"); revalidatePath("/");
}

/* ───────── affiliate ───────── */
export async function saveAffiliateSource(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requirePermission("affiliate.sources");
  const id = nul(fd.get("id")); const name = text(fd.get("name"));
  if (!name) return fail("Name is required.");
  const row = { name, network: text(fd.get("network")) || "custom", market: nul(fd.get("market")), tracking_id: nul(fd.get("tracking_id")), status: text(fd.get("status")) || "pending", api_status: text(fd.get("api_status")) || "not_available", registration_notes: nul(fd.get("registration_notes")), active: fd.get("active") === "on" };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("affiliate_sources").update(row).eq("id", id) : await supabase.from("affiliate_sources").insert(row);
  if (error) return fail(error.message);
  await audit(s.id, "affiliate_source.save", "affiliate_source", id ?? name);
  revalidatePath("/admin/affiliate");
  return done("Saved.");
}

export async function saveAffiliateLink(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requirePermission("affiliate.links");
  const productId = text(fd.get("product_id")); const url = text(fd.get("destination_url"));
  try { const u = new URL(url); if (u.protocol !== "https:") throw 0; } catch { return fail("Destination must be a valid https:// URL."); }
  const market = text(fd.get("market"));
  if (market !== "IN" && market !== "US") return fail("Choose a market.");
  const row = { product_id: productId, source_id: nul(fd.get("source_id")), market, destination_url: url, tracking_identifier: nul(fd.get("tracking_identifier")), commission_info: nul(fd.get("commission_info")), notes: nul(fd.get("notes")), is_primary: fd.get("is_primary") === "on", active: true };
  const supabase = await createClient();
  const { error } = await supabase.from("affiliate_links").insert(row);
  if (error) return fail(error.message);
  await audit(s.id, "affiliate_link.create", "product", productId);
  revalidatePath(`/admin/products/${productId}`);
  return done("Affiliate link added. Run a check to verify it.");
}

export async function deleteAffiliateLink(id: string, productId: string) {
  const s = await requirePermission("affiliate.links");
  const supabase = await createClient();
  await supabase.from("affiliate_links").delete().eq("id", id);
  await audit(s.id, "affiliate_link.delete", "affiliate_link", id);
  revalidatePath(`/admin/products/${productId}`);
}

export async function checkLink(id: string) {
  const s = await requirePermission("affiliate.links");
  await runLinkCheck(id);
  await audit(s.id, "affiliate_link.check", "affiliate_link", id);
  revalidatePath("/admin/affiliate");
}

export async function runLinkCheck(id: string) {
  const db = adminClient();
  if (!db) return;
  const { data: l } = await db.from("affiliate_links").select("id,destination_url,product_id").eq("id", id).maybeSingle();
  if (!l) return;
  let status = "broken", http: number | null = null, finalUrl: string | null = null;
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 10_000);
    const res = await fetch(l.destination_url, { method: "GET", redirect: "follow", signal: ctl.signal, headers: { "user-agent": "LUMI-LinkChecker/1.0" } });
    clearTimeout(t);
    http = res.status; finalUrl = res.url;
    // 403/429/503 usually mean the retailer blocks automated checks. We record that honestly instead of calling the link broken.
    status = res.ok ? "ok" : [403, 429, 503].includes(res.status) ? "untested" : "broken";
  } catch { status = "broken"; }
  await db.from("affiliate_links").update({ status, last_http_status: http, final_url: finalUrl, last_tested_at: new Date().toISOString() }).eq("id", id);
}

export async function importReport(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requirePermission("affiliate.reports");
  const row = { source_id: nul(fd.get("source_id")), period_start: text(fd.get("period_start")), period_end: text(fd.get("period_end")), orders: Number(text(fd.get("orders")) || 0), approved_commission: Number(text(fd.get("approved")) || 0), pending_commission: Number(text(fd.get("pending")) || 0), rejected_commission: Number(text(fd.get("rejected")) || 0), paid_commission: Number(text(fd.get("paid")) || 0), currency: text(fd.get("currency")) || "INR", origin: "manual", imported_by: s.id };
  if (!row.period_start || !row.period_end) return fail("Choose the report period.");
  const supabase = await createClient();
  const { error } = await supabase.from("affiliate_reports").insert(row);
  if (error) return fail(error.message);
  await audit(s.id, "affiliate_report.import", "affiliate_report", row.source_id ?? "");
  revalidatePath("/admin/analytics");
  return done("Report saved. Figures come from the numbers you entered from the network's own report.");
}

/* ───────── AI ───────── */
export async function runAi(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requirePermission("ai.generate");
  const kind = text(fd.get("kind")) as ContentKind;
  if (!(kind in CONTENT_KINDS)) return fail("Choose a content type.");
  const productId = text(fd.get("product_id"));
  const supabase = await createClient();
  const { data: p } = await supabase.from("products").select("*").eq("id", productId).maybeSingle();
  if (!p) return fail("Choose a product.");
  const r = await generate({
    userId: s.id, productId, kind, market: text(fd.get("market")) === "US" ? "US" : "IN", language: text(fd.get("language")) || "English",
    tone: text(fd.get("tone")) || "friendly and clear", platform: nul(fd.get("platform")) ?? undefined,
    facts: { name: p.name, brand: p.brand, shortDescription: p.short_description, specifications: p.specifications, pros: p.pros, cons: p.cons, price: p.price_verified ? formatPrice(p.price, p.currency) : null },
  });
  if (!r.ok) return fail(r.message);
  await audit(s.id, "ai.generate", "product", productId, { kind, cached: r.cached });
  return done(r.cached ? "Returned from cache (no quota used). Review and edit before using." : "Generated. Review and edit before using; nothing is published automatically.", r.text);
}

export async function setAiEnabled(enabled: boolean) {
  const s = await requirePermission("settings.manage");
  const db = adminClient();
  await db?.from("site_settings").upsert({ key: "ai_enabled", value: enabled, updated_at: new Date().toISOString() });
  await audit(s.id, "settings.ai_enabled", "site_settings", "ai_enabled", { enabled });
  revalidatePath("/admin/ai");
}

/* ───────── social ───────── */
export async function saveSocialPost(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requirePermission("social.edit");
  const status = text(fd.get("status")) || "draft";
  if (["scheduled", "published"].includes(status) && !["owner", "admin"].includes(s.role)) return fail("Only an admin can approve or schedule posts.");
  if (status === "published") return fail("A post only becomes Published when the platform confirms it. Use manual publishing and mark it afterwards.");
  const scheduled = nul(fd.get("scheduled_at"));
  const row = { platform: text(fd.get("platform")), content_type: text(fd.get("content_type")) || "static", product_id: nul(fd.get("product_id")), caption: text(fd.get("caption")), hashtags: text(fd.get("hashtags")).split(/[\s,]+/).filter(Boolean).map((h) => (h.startsWith("#") ? h : `#${h}`)), status, scheduled_at: scheduled ? new Date(scheduled).toISOString() : null, created_by: s.id };
  const id = nul(fd.get("id"));
  const supabase = await createClient();
  const { error } = id ? await supabase.from("social_posts").update(row).eq("id", id) : await supabase.from("social_posts").insert(row);
  if (error) return fail(error.message);
  await audit(s.id, "social.save", "social_post", id ?? "new");
  revalidatePath("/admin/social");
  return done("Saved.");
}

export async function markManuallyPublished(id: string) {
  const s = await requirePermission("social.approve");
  const supabase = await createClient();
  await supabase.from("social_posts").update({ status: "published", published_at: new Date().toISOString(), platform_response: { manual: true, by: s.email } }).eq("id", id);
  await audit(s.id, "social.manual_publish", "social_post", id);
  revalidatePath("/admin/social");
}

/* ───────── staff ───────── */
export async function inviteStaff(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requirePermission("staff.manage");
  const email = text(fd.get("email")); const role = text(fd.get("role")) as Role;
  if (!z.string().email().safeParse(email).success || !["admin", "editor", "viewer", "owner"].includes(role)) return fail("Enter a valid email and role.");
  const db = adminClient();
  if (!db) return fail("SUPABASE_SERVICE_ROLE_KEY is not configured.");
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const { data, error } = await db.auth.admin.inviteUserByEmail(email, { redirectTo: `${site}/admin/login` });
  if (error || !data.user) return fail(error?.message ?? "Invitation failed.");
  await db.from("profiles").update({ role, active: true }).eq("id", data.user.id);
  await audit(s.id, "staff.invite", "profile", data.user.id, { email, role });
  revalidatePath("/admin/staff");
  return done(`Invitation sent to ${email}.`);
}

export async function updateStaff(id: string, patch: { role?: Role; active?: boolean }) {
  const s = await requirePermission("staff.manage");
  if (id === s.id) throw new Error("You cannot change your own role or deactivate yourself.");
  const db = adminClient();
  await db?.from("profiles").update(patch).eq("id", id);
  await audit(s.id, "staff.update", "profile", id, patch);
  revalidatePath("/admin/staff");
}

export async function whoAmI() { return getSession(); }

/* ───────── articles ───────── */
export async function saveArticle(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requirePermission("social.edit");
  const title = text(fd.get("title"));
  if (title.length < 3) return fail("Title is required.");
  const status = text(fd.get("status")) === "published" ? "published" : "draft";
  if (status === "published" && !["owner", "admin"].includes(s.role)) return fail("Only an admin can publish.");
  const id = nul(fd.get("id"));
  const row = { title, slug: slugify(text(fd.get("slug")) || title), excerpt: nul(fd.get("excerpt")), body: text(fd.get("body")), kind: text(fd.get("kind")) === "gift_guide" ? "gift_guide" : "article", status, cover_image_url: nul(fd.get("cover_image_url")), seo_title: nul(fd.get("seo_title")), seo_description: nul(fd.get("seo_description")), ...(status === "published" ? { published_at: new Date().toISOString() } : {}) };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("articles").update(row).eq("id", id) : await supabase.from("articles").insert({ ...row, created_by: s.id });
  if (error) return fail(error.code === "23505" ? "That slug is taken." : error.message);
  await audit(s.id, "article.save", "article", id ?? row.slug);
  revalidatePath("/admin/articles"); revalidatePath("/articles"); revalidatePath("/gift-guides");
  return done("Saved.");
}
