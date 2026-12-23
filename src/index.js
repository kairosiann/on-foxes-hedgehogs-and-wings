import Anthropic from "@anthropic-ai/sdk";
import { buildSystem, isVoice } from "./prompt.js";

// Where the site lives on the domain. The folders under public/ and the paths in
// wrangler.jsonc must match it.
const BASE = "/writing/on-foxes-hedgehogs-and-wings-interactive/";
const MODEL = "claude-haiku-5-5";
const MAX_MESSAGES = 40;
const MAX_CHARS = 4000; // per visitor message
const MAX_TOTAL_CHARS = 60000;

const fail = (status, error) => Response.json({ error }, { status });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/") return Response.redirect(new URL(BASE, url), 302); // local use only
    if (url.pathname !== `${BASE}api/chat`) return env.ASSETS.fetch(request);
    if (request.method !== "POST") return fail(405, "Use POST.");
    // Stops other sites from spending this key through a visitor's browser.
    if (request.headers.get("origin") !== url.origin) return fail(403, "The chat only works from its own page.");
    if (!env.ANTHROPIC_API_KEY) return fail(503, "The chat is not connected yet: the site needs an API key.");

    const visitor = request.headers.get("cf-connecting-ip") ?? "local";
    const { success } = await env.CHAT_LIMITER.limit({ key: visitor });
    if (!success) return fail(429, "That is a lot of questions at once. Wait a minute and try again.");

    const body = await request.json().catch(() => null);
    const messages = parseMessages(body?.messages);
    if (!isVoice(body?.who) || !messages) return fail(400, "That message could not be read.");
    if (messages.length > MAX_MESSAGES || totalChars(messages) > MAX_TOTAL_CHARS) {
      return fail(400, "This conversation has grown too long. Choose “Start over” to begin a new one.");
    }

    const page = await env.ASSETS.fetch(new URL(BASE, url));
    const system = buildSystem(body.who, await page.text());
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL });

    const { readable, writable } = new TransformStream();
    ctx.waitUntil(writeReply(client, { system, messages }, writable));
    return new Response(readable, {
      headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
    });
  },
};

// Turns the page's [{role, text}] into API messages, or null if they are malformed.
export function parseMessages(input) {
  if (!Array.isArray(input) || input.length === 0) return null;
  const messages = [];
  for (const [i, message] of input.entries()) {
    const role = i % 2 === 0 ? "user" : "assistant";
    const text = message?.text;
    if (message?.role !== role || typeof text !== "string" || !text.trim()) return null;
    if (role === "user" && text.length > MAX_CHARS) return null;
    messages.push({ role, content: text });
  }
  return messages.at(-1).role === "user" ? messages : null;
}

const totalChars = (messages) => messages.reduce((sum, m) => sum + m.content.length, 0);

// Sends one JSON object per line: any number of {text}, then either {end} or {error}.
async function writeReply(client, { system, messages }, writable) {
  const writer = writable.getWriter();
  const encoder = new TextEncoder();
  const write = (event) => writer.write(encoder.encode(JSON.stringify(event) + "\n"));
  let stream;
  try {
    stream = client.messages.stream({
      model: MODEL,
      max_tokens: 8000,
      output_config: { effort: "low" },
      cache_control: { type: "ephemeral" },
      system,
      messages,
    });
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        await write({ text: event.delta.text });
      }
    }
    const { stop_reason } = await stream.finalMessage();
    if (stop_reason === "refusal") await write({ error: "They would not answer that one. Try another question." });
    else await write({ end: true });
  } catch (error) {
    stream?.abort(); // also reached when the visitor leaves, so the reply stops being billed
    console.error("chat failed", error?.status ?? "", error?.message);
    await write({ error: explain(error) }).catch(() => {});
  } finally {
    await writer.close().catch(() => {});
  }
}

function explain(error) {
  if (error instanceof Anthropic.AuthenticationError) return "The site’s API key was not accepted.";
  if (error instanceof Anthropic.RateLimitError) return "The chat is busy. Try again in a minute.";
  if (error instanceof Anthropic.APIConnectionError) return "The chat could not reach Claude. Try again.";
  return "Something went wrong while answering. Try again.";
}
