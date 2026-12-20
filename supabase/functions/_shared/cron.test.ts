import { assertEquals } from "@std/assert";
import { createCronHandler } from "./cron.ts";
import { ReauthRequired } from "./calendar/provider.ts";

const req = (headers: Record<string, string> = {}, method = "POST") => new Request("https://fn/x", { method, headers });

Deno.test("cron: valid x-cron-secret runs job, returns its result", async () => {
  let ran = 0;
  const h = createCronHandler({ secret: "s3", run: () => (ran++, Promise.resolve({ done: 2 })) });
  const res = await h(req({ "x-cron-secret": "s3" }));
  assertEquals([res.status, await res.json(), ran], [200, { done: 2 }, 1]);
});

Deno.test("cron: wrong/missing secret 401, job not run; GET 405", async () => {
  let ran = 0;
  const h = createCronHandler({ secret: "s3", run: () => (ran++, Promise.resolve(null)) });
  assertEquals((await h(req({ "x-cron-secret": "nope" }))).status, 401);
  assertEquals((await h(req())).status, 401);
  assertEquals((await h(req({ "x-cron-secret": "s3" }, "GET"))).status, 405);
  assertEquals(ran, 0);
});

Deno.test("cron: empty configured secret refuses everything", async () => {
  const h = createCronHandler({ secret: "", run: () => Promise.resolve(null) });
  assertEquals((await h(req({ "x-cron-secret": "" }))).status, 401);
});

Deno.test("cron: ReauthRequired = 200 reauth_required; other error 500 server_error", async () => {
  const a = createCronHandler({ secret: "s", run: () => Promise.reject(new ReauthRequired()) });
  const r1 = await a(req({ "x-cron-secret": "s" }));
  assertEquals([r1.status, await r1.json()], [200, { status: "reauth_required" }]);
  const b = createCronHandler({ secret: "s", run: () => Promise.reject(new Error("db down")) });
  const r2 = await b(req({ "x-cron-secret": "s" }));
  assertEquals([r2.status, await r2.json()], [500, { error: "server_error" }]);
});
