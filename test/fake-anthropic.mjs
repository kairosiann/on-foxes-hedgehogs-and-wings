// A stand-in for the Claude API, so the chat can be tried without a key or a bill.
//   node test/fake-anthropic.mjs 8788
// then start the site with ANTHROPIC_BASE_URL=http://127.0.0.1:8788 and any ANTHROPIC_API_KEY.
// A key of "bad-key" gets a 401. A question containing "refuse" gets a refusal.
import { createServer } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const SOLO = `This is a canned reply from the test server, sent slowly so that streaming can be seen.

It has a second paragraph, because real replies often do.`;
const SYMPOSIUM = `[[fox]]
A canned opening from the test server. I have several objections and will start with the smallest.

[[icarus]]
And a canned answer. I would have been over the water by now.

[[fox]]
Yes. That is the objection.`;

export function createFake({ delay = 0 } = {}) {
  const requests = []; // parsed bodies, for tests to inspect
  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw || "{}");
    requests.push({ body, headers: req.headers });

    // SDK versions differ in which of these two headers carries the key.
    const key = req.headers["x-api-key"] ?? req.headers.authorization?.replace("Bearer ", "");
    if (key === "bad-key") {
      res.writeHead(401, { "content-type": "application/json" });
      res.end(JSON.stringify({ type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } }));
      return;
    }

    const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    const refused = String(body.messages?.at(-1)?.content).includes("refuse");
    res.writeHead(200, { "content-type": "text/event-stream" });
    send("message_start", {
      message: {
        id: "msg_fake", type: "message", role: "assistant", model: body.model, content: [],
        stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 },
      },
    });
    if (!refused) {
      send("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
      const text = String(body.system).startsWith("You write a symposium") ? SYMPOSIUM : SOLO;
      for (const piece of text.match(/[\s\S]{1,6}/g)) {
        if (res.destroyed) return;
        send("content_block_delta", { index: 0, delta: { type: "text_delta", text: piece } });
        if (delay) await sleep(delay);
      }
      send("content_block_stop", { index: 0 });
    }
    send("message_delta", {
      delta: { stop_reason: refused ? "refusal" : "end_turn", stop_sequence: null },
      usage: { output_tokens: 1 },
    });
    send("message_stop", {});
    res.end();
  });
  return { server, requests, solo: SOLO, symposium: SYMPOSIUM };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const port = Number(process.argv[2] ?? 8788);
  createFake({ delay: 60 }).server.listen(port, "127.0.0.1", () => console.log(`Fake Claude API on http://127.0.0.1:${port}`));
}
