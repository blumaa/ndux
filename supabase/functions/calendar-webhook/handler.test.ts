import { assertEquals } from "@std/assert";
import { createWebhookHandler } from "./handler.ts";
import { fakeDb, ok } from "../_shared/testing.ts";

const ping = (state: string, token = "tok", id = "ch1") =>
  new Request("https://fn/calendar-webhook", {
    method: "POST",
    headers: {
      "x-goog-channel-id": id,
      "x-goog-channel-token": token,
      "x-goog-resource-state": state,
      "x-goog-message-number": "2",
    },
  });

function setup(valid: boolean) {
  const d = fakeDb({ calendar_check_channel: () => ok(valid) });
  const bg: Promise<unknown>[] = [];
  let syncs = 0;
  const h = createWebhookHandler({
    db: d.db,
    background: (p) => void bg.push(p),
    sync: () => (syncs++, Promise.resolve()),
  });
  return { d, bg, h, syncs: () => syncs };
}

Deno.test("webhook: valid exists ping = 200 now, sync in background", async () => {
  const s = setup(true);
  const res = await s.h(ping("exists"));
  assertEquals(res.status, 200);
  assertEquals(s.d.named("calendar_check_channel")[0].args, { p_channel_id: "ch1", p_token: "tok" });
  assertEquals(s.bg.length, 1);
  await Promise.all(s.bg);
  assertEquals(s.syncs(), 1);
});

Deno.test("webhook: sync handshake = 200, no sync", async () => {
  const s = setup(true);
  assertEquals((await s.h(ping("sync"))).status, 200);
  assertEquals(s.bg.length, 0);
});

Deno.test("webhook: bad token = 403, no sync", async () => {
  const s = setup(false);
  assertEquals((await s.h(ping("exists", "forged"))).status, 403);
  assertEquals(s.bg.length, 0);
});

Deno.test("webhook: missing headers = 400 without DB call", async () => {
  const s = setup(true);
  assertEquals((await s.h(new Request("https://fn/calendar-webhook", { method: "POST" }))).status, 400);
  assertEquals(s.d.calls.length, 0);
});

Deno.test("webhook: background sync failure is caught (no unhandled rejection)", async () => {
  const d = fakeDb({ calendar_check_channel: () => ok(true) });
  const bg: Promise<unknown>[] = [];
  const h = createWebhookHandler({
    db: d.db,
    background: (p) => void bg.push(p),
    sync: () => Promise.reject(new Error("x")),
  });
  assertEquals((await h(ping("exists"))).status, 200);
  await Promise.all(bg); // would reject if not caught
});
