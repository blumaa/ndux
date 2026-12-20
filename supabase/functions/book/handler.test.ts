import { assertEquals } from "@std/assert";
import { type BookConfig, createBookHandler } from "./handler.ts";
import { fail, fakeDb, ok, on, scriptedFetch } from "../_shared/testing.ts";
import { sha256Hex } from "../_shared/crypto.ts";

const ORIGIN = "https://site.test";
const TS = "challenges.cloudflare.com";
const body = {
  service_id: "11111111-1111-4111-8111-111111111111",
  start: "2027-01-05T15:00:00Z",
  name: "Ana",
  email: "ana@example.com",
  phone: "",
  notes: "",
  first_visit: true,
  website: "",
  turnstile_token: "tok",
};
const cfg: BookConfig = { siteOrigin: ORIGIN, turnstileSecret: "sec", allowNoTurnstile: false, rateLimitSalt: "salt" };
const post = (b: unknown, headers: Record<string, string> = {}) =>
  new Request("https://fn/book", {
    method: "POST",
    headers: { origin: ORIGIN, "content-type": "application/json", "x-forwarded-for": "9.9.9.9", ...headers },
    body: typeof b === "string" ? b : JSON.stringify(b),
  });
const passTs = () => scriptedFetch([on("POST", TS, { json: { success: true } })]);
const booked = { booking_id: "b1", manage_token: "m1" };
const happyDb = () => fakeDb({ rate_limit_allow: () => ok(true), book_slot: () => ok([booked]) });

Deno.test("book: happy path returns booking + CORS, passes args to book_slot", async () => {
  const d = happyDb();
  const res = await createBookHandler({ db: d.db, fetch: passTs().fetch, cfg })(post(body));
  assertEquals(res.status, 200);
  assertEquals(await res.json(), booked);
  assertEquals(res.headers.get("access-control-allow-origin"), ORIGIN);
  assertEquals(d.named("book_slot")[0].args, {
    p_service: body.service_id,
    p_start: body.start,
    p_name: "Ana",
    p_email: "ana@example.com",
    p_phone: "",
    p_notes: "",
    p_first_visit: true,
  });
});

Deno.test("book: IP rate key = sha256(ip + salt), bucket book_ip", async () => {
  const d = happyDb();
  await createBookHandler({ db: d.db, fetch: passTs().fetch, cfg })(post(body));
  const a = d.named("rate_limit_allow")[0].args;
  assertEquals(a.p_bucket, "book_ip");
  assertEquals(a.p_key_hash, await sha256Hex("9.9.9.9salt"));
});

Deno.test("book: OPTIONS preflight 204; GET 405", async () => {
  const h = createBookHandler({ db: happyDb().db, fetch: scriptedFetch([]).fetch, cfg });
  assertEquals(
    (await h(new Request("https://fn/book", { method: "OPTIONS", headers: { origin: ORIGIN } }))).status,
    204,
  );
  assertEquals((await h(new Request("https://fn/book"))).status, 405);
});

Deno.test("book: honeypot filled = invalid_input, no captcha, no db", async () => {
  const d = happyDb();
  const f = scriptedFetch([]);
  const res = await createBookHandler({ db: d.db, fetch: f.fetch, cfg })(post({ ...body, website: "spam" }));
  assertEquals([res.status, await res.json()], [400, { error: "invalid_input" }]);
  assertEquals([d.calls.length, f.calls.length], [0, 0]);
});

Deno.test("book: malformed json / wrong types = invalid_input", async () => {
  const h = createBookHandler({ db: happyDb().db, fetch: scriptedFetch([]).fetch, cfg });
  assertEquals((await h(post("{nope"))).status, 400);
  assertEquals((await h(post({ ...body, first_visit: "yes" }))).status, 400);
  assertEquals((await h(post({ ...body, email: undefined }))).status, 400);
});

Deno.test("book: IP over limit = 429 rate_limited, no captcha spent", async () => {
  const d = fakeDb({ rate_limit_allow: () => ok(false) });
  const f = scriptedFetch([]);
  const res = await createBookHandler({ db: d.db, fetch: f.fetch, cfg })(post(body));
  assertEquals([res.status, await res.json()], [429, { error: "rate_limited" }]);
  assertEquals(f.calls.length, 0);
});

Deno.test("book: captcha fail = 403 captcha_failed, book_slot not called", async () => {
  const d = happyDb();
  const f = scriptedFetch([on("POST", TS, { json: { success: false } })]);
  const res = await createBookHandler({ db: d.db, fetch: f.fetch, cfg })(post(body));
  assertEquals([res.status, await res.json()], [403, { error: "captcha_failed" }]);
  assertEquals(d.named("book_slot").length, 0);
});

Deno.test("book: no secret + no override = 500 server_misconfigured", async () => {
  const res = await createBookHandler({
    db: happyDb().db,
    fetch: scriptedFetch([]).fetch,
    cfg: { ...cfg, turnstileSecret: "" },
  })(post(body));
  assertEquals([res.status, await res.json()], [500, { error: "server_misconfigured" }]);
});

Deno.test("book: no secret + ALLOW_NO_TURNSTILE skips captcha", async () => {
  const f = scriptedFetch([]);
  const res = await createBookHandler({
    db: happyDb().db,
    fetch: f.fetch,
    cfg: { ...cfg, turnstileSecret: "", allowNoTurnstile: true },
  })(post(body));
  assertEquals(res.status, 200);
  assertEquals(f.calls.length, 0);
});

Deno.test("book: SQL errors mapped to snake codes + status", async () => {
  const cases: Array<[string, string | undefined, number, string]> = [
    ["invalid_input", "P0001", 400, "invalid_input"],
    ["rate_limited", "P0001", 429, "rate_limited"],
    ["slot_unavailable", "P0001", 422, "slot_unavailable"],
    ["slot_taken", "P0001", 409, "slot_taken"],
    ["not_found", "P0001", 404, "not_found"],
    ['invalid input syntax for type uuid: "x"', "22P02", 400, "invalid_input"],
    ['invalid input syntax for type timestamp with time zone: "x"', "22007", 400, "invalid_input"],
    ["connection reset", undefined, 500, "server_error"],
  ];
  for (const [message, code, status, error] of cases) {
    const d = fakeDb({ rate_limit_allow: () => ok(true), book_slot: () => fail(message, code) });
    const res = await createBookHandler({ db: d.db, fetch: passTs().fetch, cfg })(post(body));
    assertEquals([res.status, await res.json()], [status, { error }], message);
  }
});

Deno.test("book: missing RATE_LIMIT_SALT = 500 server_misconfigured (unsalted IPv4 hash is reversible)", async () => {
  const res = await createBookHandler({
    db: happyDb().db,
    fetch: scriptedFetch([]).fetch,
    cfg: { ...cfg, rateLimitSalt: "" },
  })(post(body));
  assertEquals([res.status, await res.json()], [500, { error: "server_misconfigured" }]);
});
