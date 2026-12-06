import "server-only";

export type PublishResult = { ok: true; platformPostId: string; response: unknown } | { ok: false; error: string; retryable: boolean };

/** Platform adapters. Each returns ok only when the platform confirms. None are connected until official OAuth credentials exist. */
export async function publishToPlatform(platform: "instagram" | "facebook" | "pinterest", connected: boolean): Promise<PublishResult> {
  if (!connected) return { ok: false, retryable: false, error: `${platform} is not connected (no OAuth credentials). Publish manually from the Social studio.` };
  return { ok: false, retryable: false, error: `${platform} adapter is not implemented yet. Publish manually.` };
}
