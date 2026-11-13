import { runWatch } from "./price-watch.ts";

const catalogItem = process.argv[2] ?? "TypeScript observability SDK";
const domains = (process.argv[3] ?? "example.com").split(",");

const result = await runWatch({ catalogItem, referenceAmount: 100, domains });
console.log(JSON.stringify({ catalogItem, matches: result.matches.length, scheduled: result.scheduled }));
