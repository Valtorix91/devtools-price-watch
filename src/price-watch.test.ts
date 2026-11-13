import { strict as assert } from "node:assert";
import { shouldAlert, watchRequest } from "./price-watch.ts";

assert.equal(shouldAlert(89, 100), true);
assert.equal(shouldAlert(100, 100), false);
assert.throws(() => watchRequest.parse({ catalogItem: "SDK", referenceAmount: 10, domains: [] }));
console.log("price decision test passed");
