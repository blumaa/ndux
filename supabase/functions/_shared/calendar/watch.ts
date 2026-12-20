// Push channel lifecycle. Google channels expire (default 7 d); renew when < 2 d left.
import { call, type Db } from "../db.ts";
import { loadState, type ProviderFor } from "./state.ts";

const RENEW_BEFORE_MS = 2 * 24 * 3600 * 1000;

export type WatchDeps = {
  db: Db;
  provider: ProviderFor;
  address: string;
  now: () => Date;
  newId: () => string;
  newToken: () => string;
  force?: boolean;
};
export type WatchResult = { status: "skipped" | "fresh" } | { status: "renewed"; expiresAt: string | null };

export async function renewChannel(d: WatchDeps): Promise<WatchResult> {
  const state = await loadState(d.db);
  if (!state) return { status: "skipped" };
  const exp = state.channel_expires_at ? Date.parse(state.channel_expires_at) : 0;
  if (!d.force && state.channel_id && exp - d.now().getTime() > RENEW_BEFORE_MS) return { status: "fresh" };

  const provider = d.provider(state.calendar_id);
  const token = d.newToken();
  const ch = await provider.watch({ channelId: d.newId(), token, address: d.address });
  const expiresAt = ch.expiresAt?.toISOString() ?? null;
  await call(d.db, "calendar_save_channel", {
    p_channel_id: ch.channelId,
    p_resource_id: ch.resourceId,
    p_token: token,
    p_expires_at: expiresAt,
  });
  // Old channel would expire anyway; stop = fewer stray pings. Its token no longer verifies.
  if (state.channel_id && state.channel_resource_id) {
    await provider.stop({ channelId: state.channel_id, resourceId: state.channel_resource_id })
      .catch((e) => console.warn("channel stop failed", String(e)));
  }
  return { status: "renewed", expiresAt };
}
