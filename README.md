# On Foxes, Hedgehogs, and Wings

An essay as a website. Marked phrases open background notes, and a chat lets readers argue with Isaiah Berlin, his fox and hedgehog, Daedalus and Icarus.

It is a static page plus one small Cloudflare Worker, which holds the API key so that the browser never sees it.

## Run it locally

Needs Node 20 or later.

```bash
npm install
```

```bash
cp .dev.vars.example .dev.vars
```

Put an Anthropic API key in `.dev.vars` (git ignores that file), then:

```bash
npm run dev
```

Without a key everything works except the chat, which says it is not connected.

## Put it online

```bash
npx wrangler login
```

```bash
npm run deploy
```

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

The deploy prints a `workers.dev` address. To use a subdomain of a domain already on Cloudflare, add this to `wrangler.jsonc` and deploy again:

```jsonc
"routes": [{ "pattern": "wings.ryanhwangkim.com", "custom_domain": true }]
```

Anyone who finds the page can use the chat, and the key's owner pays. Each visitor is limited to about 12 messages a minute, but that does not cap the total, so set a monthly spend limit in the Claude Console as well.

The chat uses Claude Haiku 5.5, the cheapest current Claude model. To change the model, edit `MODEL` in `src/index.js`.

## Edit it

| To change | Edit |
|---|---|
| The essay | The `<article>` in `public/index.html`. The chat reads the same text. |
| A hover note | `public/notes.js`. The chat uses these too. |
| Which phrase opens a note | Wrap it in `<a class="ref" data-note="name">` in the essay |
| The cursor effect | `public/cursor.js` |
| How a character thinks and talks | `src/prompt.js` |

## Test it

```bash
npm test
```

The tests use a stand-in for the Claude API, so they need no key and cost nothing. To try the chat in a browser the same way, run `node test/fake-anthropic.mjs 8788`, and put `ANTHROPIC_API_KEY=test` and `ANTHROPIC_BASE_URL=http://127.0.0.1:8788` in `.dev.vars`.
