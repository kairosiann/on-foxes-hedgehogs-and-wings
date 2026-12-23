import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import worker, { parseMessages } from "../src/index.js";
import { buildSystem, isVoice } from "../src/prompt.js";
import { CAST } from "../public/writing/on-foxes-hedgehogs-and-wings-interactive/notes.js";
import { createFake } from "./fake-anthropic.mjs";

const PAGE = `<html><nav>Menu words</nav><article id="essay-text">
<p>First <a class="ref" data-note="berlin">marked phrase</a> &amp; more.</p>
<p>Second paragraph.</p></article><aside>Card words</aside></html>`;
const SITE = "https://wings.example";

const fake = createFake();
let baseURL;
before(async () => {
  await new Promise((resolve) => fake.server.listen(0, "127.0.0.1", resolve));
  baseURL = `http://127.0.0.1:${fake.server.address().port}`;
});
after(() => {
  fake.server.close();
  fake.server.closeAllConnections();
});
beforeEach(() => (fake.requests.length = 0));

const ask = (text) => [{ role: "user", text }];

async function chat({ body = { who: "berlin", messages: ask("Hello") }, headers = {}, env = {}, method = "POST" } = {}) {
  const pending = [];
  const response = await worker.fetch(
    new Request(`${SITE}/writing/on-foxes-hedgehogs-and-wings-interactive/api/chat`, {
      method,
      headers: { origin: SITE, "content-type": "application/json", ...headers },
      body: method === "POST" ? JSON.stringify(body) : undefined,
    }),
    {
      ANTHROPIC_API_KEY: "test-key",
      ANTHROPIC_BASE_URL: baseURL,
      ASSETS: { fetch: async () => new Response(PAGE) },
      CHAT_LIMITER: { limit: async () => ({ success: true }) },
      ...env,
    },
    { waitUntil: (promise) => pending.push(promise) },
  );
  const raw = await response.text();
  await Promise.all(pending);
  const events = raw.trim().split("\n").map((line) => JSON.parse(line));
  return { status: response.status, events, text: events.map((e) => e.text ?? "").join("") };
}

test("parseMessages accepts alternating turns that end with the visitor", () => {
  assert.deepEqual(
    parseMessages([{ role: "user", text: "a" }, { role: "assistant", text: "b" }, { role: "user", text: "c" }]),
    [{ role: "user", content: "a" }, { role: "assistant", content: "b" }, { role: "user", content: "c" }],
  );
});

test("parseMessages rejects malformed conversations", () => {
  const bad = [
    undefined, [], "hi", [null], ask("  "), ask(5), ask("x".repeat(4001)),
    [{ role: "assistant", text: "a" }], [{ role: "system", text: "a" }],
    [{ role: "user", text: "a" }, { role: "assistant", text: "b" }],
    [{ role: "user", text: "a" }, { role: "user", text: "b" }],
  ];
  for (const input of bad) assert.equal(parseMessages(input), null, JSON.stringify(input));
});

test("isVoice knows the cast and nothing else", () => {
  for (const who of [...Object.keys(CAST), "symposium"]) assert.ok(isVoice(who), who);
  for (const who of ["toString", "gaddis", "", null, undefined, ["fox"]]) assert.equal(isVoice(who), false);
});

test("buildSystem includes the essay and notes as clean text", () => {
  for (const who of [...Object.keys(CAST), "symposium"]) {
    const system = buildSystem(who, PAGE);
    assert.match(system, /First marked phrase & more\.\n\nSecond paragraph\./);
    assert.match(system, /10\^170/);
    assert.match(system, /Fourteen of 333/);
    assert.doesNotMatch(system, /Menu words|Card words|<p>|<svg|figcaption|undefined/);
  }
  assert.notEqual(buildSystem("fox", PAGE), buildSystem("hedgehog", PAGE));
  for (const who of Object.keys(CAST)) assert.ok(buildSystem("symposium", PAGE).includes(`[[${who}]]`));
});

test("buildSystem fails loudly if the page has no essay", () => {
  assert.throws(() => buildSystem("fox", "<html></html>"), /no <article>/);
});

test("a reply streams through and ends", async () => {
  const { status, events, text } = await chat();
  assert.equal(status, 200);
  assert.equal(text, fake.solo);
  assert.deepEqual(events.at(-1), { end: true });
  const { body } = fake.requests[0];
  assert.equal(body.model, "claude-haiku-5-5");
  assert.equal(body.fallbacks, undefined);
  assert.deepEqual(body.messages, [{ role: "user", content: "Hello" }]);
});

test("a symposium reply carries speaker markers", async () => {
  const { text } = await chat({ body: { who: "symposium", messages: ask("Well?") } });
  assert.equal(text, fake.symposium);
});

test("a rejected key and a refusal become readable errors", async () => {
  const rejected = await chat({ env: { ANTHROPIC_API_KEY: "bad-key" } });
  assert.match(rejected.events.at(-1).error, /key was not accepted/);
  const refused = await chat({ body: { who: "fox", messages: ask("please refuse") } });
  assert.match(refused.events.at(-1).error, /would not answer/);
});

test("requests that should not reach Claude are turned away", async () => {
  const limited = { CHAT_LIMITER: { limit: async () => ({ success: false }) } };
  const long = Array.from({ length: 41 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: "x" }));
  const cases = [
    [403, { headers: { origin: "https://elsewhere.example" } }],
    [503, { env: { ANTHROPIC_API_KEY: "" } }],
    [429, { env: limited }],
    [405, { method: "GET" }],
    [400, { body: { who: "gaddis", messages: ask("Hi") } }],
    [400, { body: { who: "fox", messages: [] } }],
    [400, { body: { who: "fox", messages: long } }],
  ];
  for (const [status, options] of cases) {
    const result = await chat(options);
    assert.equal(result.status, status);
    assert.ok(result.events[0].error);
  }
  assert.equal(fake.requests.length, 0);
});
