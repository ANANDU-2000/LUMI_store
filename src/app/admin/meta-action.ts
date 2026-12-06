"use server";
import { requirePermission } from "@/lib/auth";
import { fetchOpenGraph, type MetaResult } from "@/lib/metadata-fetch";

export async function fetchProductMeta(url: string): Promise<MetaResult> {
  await requirePermission("products.edit");
  return fetchOpenGraph(url);
}
