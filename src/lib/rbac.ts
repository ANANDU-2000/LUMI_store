export type Role = "owner" | "admin" | "editor" | "viewer";

export const PERMISSIONS = {
  "products.read": ["owner", "admin", "editor", "viewer"],
  "products.edit": ["owner", "admin", "editor"],
  "products.approve": ["owner", "admin"],
  "products.delete": ["owner", "admin"],
  "categories.manage": ["owner", "admin"],
  "homepage.manage": ["owner", "admin"],
  "affiliate.links": ["owner", "admin"],
  "affiliate.sources": ["owner"],
  "affiliate.reports": ["owner", "admin"],
  "social.edit": ["owner", "admin", "editor"],
  "social.approve": ["owner", "admin"],
  "ai.generate": ["owner", "admin", "editor"],
  "ai.usage": ["owner", "admin"],
  "analytics.read": ["owner", "admin", "viewer"],
  "staff.manage": ["owner"],
  "settings.manage": ["owner"],
  "audit.read": ["owner"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | null | undefined, perm: Permission): boolean {
  if (!role) return false;
  return (PERMISSIONS[perm] as readonly Role[]).includes(role);
}

/** Editors may only move products between pre-approval states. */
export const EDITOR_STATUSES = ["research", "draft", "ready_for_review"] as const;
export function canSetProductStatus(role: Role | null | undefined, status: string): boolean {
  if (role === "owner" || role === "admin") return true;
  if (role === "editor") return (EDITOR_STATUSES as readonly string[]).includes(status);
  return false;
}
