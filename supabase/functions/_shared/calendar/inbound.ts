// Google -> DB. Incremental via syncToken; 410 or no token = full sync from now-1d with reset.
import { call, type Db } from "../db.ts";
import { type ChangeSet, SyncTokenExpired } from "./provider.ts";
import { planInbound } from "./reconcile.ts";
import { loadState, type ProviderFor } from "./state.ts";

const FULL_SYNC_LOOKBACK_MS = 24 * 3600 * 1000;

export type InboundDeps = { db: Db; provider: ProviderFor; now: () => Date };
export type InboundResult = { status: "skipped" } | { status: "synced"; reset: boolean; result: unknown };

export async function runInboundSync(d: InboundDeps, opts: { full?: boolean } = {}): Promise<InboundResult> {
  const state = await loadState(d.db);
  if (!state) return { status: "skipped" };
  const provider = d.provider(state.calendar_id);
  const timeMin = new Date(d.now().getTime() - FULL_SYNC_LOOKBACK_MS);
  const token = opts.full ? null : state.sync_token;

  let changes: ChangeSet;
  let reset = token === null;
  if (token) {
    try {
      changes = await provider.listChanges(token, {});
    } catch (e) {
      if (!(e instanceof SyncTokenExpired)) throw e;
      changes = await provider.listChanges(null, { timeMin });
      reset = true;
    }
  } else {
    changes = await provider.listChanges(null, { timeMin });
  }

  const plan = planInbound(changes.events);
  const result = await call(d.db, "sync_apply_inbound", {
    p_calendar_id: state.calendar_id,
    p_reset: reset,
    p_prev_token: state.sync_token,
    p_next_token: changes.nextSyncToken,
    p_busy: plan.busy,
    p_removed: plan.removed,
    p_moves: plan.moves,
  });
  return { status: "synced", reset, result };
}
