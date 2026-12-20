// Google push notification. Docs: developers.google.com/workspace/calendar/api/guides/push
// Ack fast (200), sync in background. Body is empty; headers carry everything.
import type { Db } from "../_shared/db.ts";

export type WebhookDeps = {
  db: Db;
  background: (p: Promise<unknown>) => void; // EdgeRuntime.waitUntil
  sync: () => Promise<unknown>;
};

export function createWebhookHandler({ db, background, sync }: WebhookDeps) {
  return async (req: Request): Promise<Response> => {
    const channelId = req.headers.get("x-goog-channel-id");
    const token = req.headers.get("x-goog-channel-token");
    const state = req.headers.get("x-goog-resource-state");
    if (!channelId || !token || !state) return new Response(null, { status: 400 });

    const { data, error } = await db.rpc<boolean>("calendar_check_channel", {
      p_channel_id: channelId,
      p_token: token,
    });
    if (error) {
      console.error("calendar_check_channel", error.message);
      return new Response(null, { status: 500 }); // Google retries with backoff
    }
    if (data !== true) return new Response(null, { status: 403 });

    // "sync" = handshake right after watch; nothing changed yet.
    if (state !== "sync") {
      background(sync().catch((e) => console.error("inbound sync failed", String(e))));
    }
    return new Response(null, { status: 200 });
  };
}
