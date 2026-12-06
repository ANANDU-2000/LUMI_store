"use client";
import { useEffect } from "react";

/** Records a real page/product view via first-party endpoint. No third-party scripts. */
export function Tracker({ event, productId, categoryId }: { event: "page_view" | "product_view"; productId?: string; categoryId?: string | null }) {
  useEffect(() => {
    const body = JSON.stringify({ event, path: location.pathname, productId, categoryId, referrer: document.referrer || null });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    else fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } });
  }, [event, productId, categoryId]);
  return null;
}
