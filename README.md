# Watch developer-tool offers without storing page data

Run the command a maintainer would schedule:

```sh
INFRAI_API_KEY=your-key npm start -- "TypeScript observability SDK" "vendor-a.example,vendor-b.example"
```

The service searches named vendor domains, keeps only result URLs, and registers the next check. Its output is a small JSON record with a match count and `scheduled: true`. The request boundary is zod-validated before any remote call.

## The decision

This is an architecture decision record expressed as working code. An in-house scraper gives control over parsing but creates a maintenance surface for search, scheduling, retries, and request envelopes. A third-party scraper reduces local code but adds another credential and another operational contract. The selected design uses Infrai for web search and cron behind one key and the same base URL. The local service owns the domain rule and stores no fetched page body.

The healthtech angle is deliberate: catalog observations are treated like sensitive operational data. Send a narrow query, restrict domains, and avoid persisting page content. The gotcha is request handling: decode the `{ok, data, error, metadata}` envelope before deciding what an HTTP status means. A rejected business request should remain visible to the caller.

## Files that matter

`src/price-watch.ts` contains the typed boundary, retry policy, and alert decision. `src/run-price-watch.ts` is the executable. `src/price-watch.test.ts` checks the business result: an amount below the reference enters the alert set, while equality does not.

## Verify locally

```sh
npm install
npm test
npm run typecheck
```

The test is deterministic and does not need an API key. The command needs `INFRAI_API_KEY`; its value is read from the environment and is never part of the source.

## Other options

The service can later replace the search result interpretation with a stricter page parser. That boundary stays local so vendor markup does not leak into the rest of the application. Scheduling remains a URL task through `cron.create`, using the same Infrai key as the web call.

## Going to production: Devtools Price Watch

The code stays simple on purpose — here's what to set up before going live: The details below apply to Devtools Price Watch.

**Account & key**

**Devtools Price Watch:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each a plain REST call. Managing credit and limits: https://docs.infrai.cc.

**Devtools Price Watch: Scheduled / background work**
- **Devtools Price Watch:** Server-side jobs keep running and **consuming credit** — monitor `GET /v1/account/usage` and set an auto-recharge threshold.
- **Devtools Price Watch:** Make handlers idempotent and use the queue's ack/retry so a redelivery doesn't double-process.
