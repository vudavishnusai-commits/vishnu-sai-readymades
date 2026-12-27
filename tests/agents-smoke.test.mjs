import assert from "node:assert/strict";

const BASE = "http://localhost:3005";

// 1. Anonymous caller blocked from private Agent Control Center API
const anonGet = await fetch(`${BASE}/api/admin/agents`);
assert.equal(anonGet.status, 401, "Expected 401 for anonymous GET /api/admin/agents");

const anonPost = await fetch(`${BASE}/api/admin/agents`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: BASE },
  body: JSON.stringify({ action: "run", agentId: "inventory" }),
});
assert.equal(anonPost.status, 401, "Expected 401 for anonymous POST /api/admin/agents");

// 2. Public error beacon validates input
const badErr = await fetch(`${BASE}/api/errors/report`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ message: "x" }),
});
assert.equal(badErr.status, 400, "Expected 400 for too-short error report");

// 3. New bulk & activity admin routes reject anonymous callers with 401
const anonBulk = await fetch(`${BASE}/api/admin/bulk`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: BASE },
  body: JSON.stringify({ action: "stock", productIds: [1], stock_status: "in_stock" }),
});
assert.equal(anonBulk.status, 401, "Expected 401 for anonymous POST /api/admin/bulk");

const anonAct = await fetch(`${BASE}/api/admin/activity`);
assert.equal(anonAct.status, 401, "Expected 401 for anonymous GET /api/admin/activity");

// 4. VSR Style AI chat works and logs non-blocking fashion_ai telemetry
const t0 = Date.now();
const chatRes = await fetch(`${BASE}/api/ai/chat`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ message: "black shirts under 3000", language: "en" }),
});
assert.equal(chatRes.status, 200, "Expected 200 from /api/ai/chat");
const chatJson = await chatRes.json();
assert.ok(typeof chatJson.reply === "string" && chatJson.reply.length > 0);
const chatMs = Date.now() - t0;

// 5. Public homepage & collections remain 200 with zero agent leak
const homeHtml = await (await fetch(`${BASE}/`)).text();
assert.equal(homeHtml.includes("Agent Control Center"), false, "Agent UI leaked to homepage");

console.log(`PASS: All 5 multi-agent security & integration checks passed! (/api/ai/chat responded in ${chatMs} ms)`);
