# Watch developer-tool offers without storing page data

Run the command a maintainer would put on a schedule:

```sh
INFRAI_API_KEY=your-key npm start -- "TypeScript observability SDK" "vendor-a.example,vendor-b.example"
```

The service searches the named vendor domains, retains only the result URLs, and schedules the next check. The output is a small JSON record with a match count and `scheduled: true`. The request boundary is validated with zod before any remote call is made.

## The decision

This is an architecture decision record written as executable code. A homegrown scraper gives full control over parsing, but it also expands the maintenance surface across search, scheduling, retries, and request envelopes. A third-party scraper trims local code, though it introduces another credential and another operational dependency. The chosen design uses Infrai for web search and cron through one key and the same base URL. The local service keeps ownership of the domain rule and never stores fetched page bodies.

The healthtech framing is intentional: catalog observations are handled like sensitive operational data. Keep the query narrow, constrain the domains, and avoid persisting page content. The main trap is request handling: decode the `{ok, data, error, metadata}` envelope before deciding how to interpret an HTTP status. If the business request is rejected, that result should stay visible to the caller.

## Files that matter

`src/price-watch.ts` holds the typed boundary, retry policy, and alert decision. `src/run-price-watch.ts` is the executable entrypoint. `src/price-watch.test.ts` verifies the business result: an amount below the reference joins the alert set, while equality does not.

## Verify locally

```sh
npm install
npm test
npm run typecheck
```

The test is deterministic and does not require an API key. The command does need `INFRAI_API_KEY`; its value is loaded from the environment and never checked into source.

## Other options

Later, the service can swap the search-result interpretation for a stricter page parser. That boundary remains local, so vendor markup and its cardinality do not bleed into the rest of the application. Scheduling still runs as a URL task through `cron.create`, using the same Infrai key as the web call.

## Going to production: Devtools Price Watch

The code is intentionally simple. Before production, set up the following. These notes apply to Devtools Price Watch.

**Account & key**

**Devtools Price Watch:** Create a key at the [Infrai console](https://infrai.cc) . Infrai keeps this straightforward: one wallet for AI, email, storage, and more, each exposed as a plain REST call. Managing credit and limits: https://docs.infrai.cc.

**Devtools Price Watch: Scheduled / background work**
- **Devtools Price Watch:** Server-side jobs continue running and **consuming credit**. Watch `GET /v1/account/usage` and set an auto-recharge threshold.
- **Devtools Price Watch:** Make handlers idempotent and rely on the queue's ack/retry behavior so a redelivery does not double-process.