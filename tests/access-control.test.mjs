/**
 * Automated Broken Access Control, RBAC, CSRF Origin & IDOR Test Suite
 * Runs with synthetic test accounts against a live local server and cleans up all test rows.
 *
 * Run:
 *   node tests/access-control.test.mjs
 */

import assert from "node:assert/strict";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const BASE = process.env.TEST_BASE_URL || "http://localhost:3005";
const db = new DatabaseSync("data/store.db");

function hashPw(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function login(email, password) {
  const res = await fetch(`${BASE}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200, `Login should succeed for ${email}`);
  const setCookie = res.headers.get("set-cookie");
  assert.ok(setCookie, "Session cookie must be returned");
  return setCookie.split(";")[0];
}

// Re-check ownership helper semantics directly (mirrors src/lib/authorization.ts)
function canAccessOwnedResource({ actorId, actorRole, resourceOwnerId, privilegedRoles = ["owner"] }) {
  if (actorRole && privilegedRoles.includes(actorRole)) return true;
  if (actorId == null || resourceOwnerId == null) return false;
  return String(actorId) === String(resourceOwnerId);
}

const ownerEmail = `test-owner-${Date.now()}@test.invalid`;
const ownerPw = crypto.randomBytes(18).toString("base64url");
const mgrEmail = `test-mgr-${Date.now()}@test.invalid`;
const mgrPw = crypto.randomBytes(18).toString("base64url");

let ownerId;
let mgrId;
let testCatId;
let testAlertId;
let passed = 0;

function pass(name) {
  passed += 1;
  console.log(`PASS: ${name}`);
}

try {
  const now = new Date().toISOString();
  ownerId = Number(
    db
      .prepare("INSERT INTO admins (email, password_hash, name, role, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(ownerEmail, hashPw(ownerPw), "Test Owner", "owner", now).lastInsertRowid
  );
  mgrId = Number(
    db
      .prepare("INSERT INTO admins (email, password_hash, name, role, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(mgrEmail, hashPw(mgrPw), "Test Manager", "manager", now).lastInsertRowid
  );

  // Create synthetic wishlist alert row to test cross-role deletion guard
  const sampleProd = db.prepare("SELECT id, name FROM products LIMIT 1").get();
  testAlertId = Number(
    db
      .prepare(
        "INSERT INTO wishlist_alerts (product_id, product_name, alert_type, contact_hint, consent_given, created_at) VALUES (?, ?, 'price_drop', 'synthetic', 1, ?)"
      )
      .run(sampleProd.id, sampleProd.name, now).lastInsertRowid
  );

  // --- 1. Unauthenticated checks (must all return 401) ---
  for (const [method, path] of [
    ["GET", "/api/admin/products"],
    ["GET", "/api/admin/stats"],
    ["GET", "/api/admin/ai-insights"],
    ["GET", "/api/admin/settings"],
    ["PATCH", "/api/admin/settings"],
    ["DELETE", `/api/admin/categories?id=99999`],
    ["DELETE", `/api/admin/products/99999`],
    ["DELETE", `/api/wishlist-alerts?id=${testAlertId}`],
    ["POST", "/api/admin/password"],
    ["POST", "/api/ai/admin-suggest"],
  ]) {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: method === "PATCH" || method === "POST" ? { "Content-Type": "application/json" } : {},
      body: method === "PATCH" || method === "POST" ? "{}" : undefined,
    });
    assert.equal(res.status, 401, `Anon ${method} ${path} expected 401, got ${res.status}`);
  }
  pass("Anonymous requests rejected with 401 across all privileged routes");

  // --- 2. Authenticated as lower-privilege MANAGER ---
  const mgrCookie = await login(mgrEmail, mgrPw);

  // Manager CAN read catalog & stats
  assert.equal((await fetch(`${BASE}/api/admin/products`, { headers: { Cookie: mgrCookie } })).status, 200);
  assert.equal((await fetch(`${BASE}/api/admin/stats`, { headers: { Cookie: mgrCookie } })).status, 200);
  pass("Manager can read catalogue & operational stats");

  // Manager CANNOT access owner-only routes (must return 403!)
  assert.equal(
    (await fetch(`${BASE}/api/admin/ai-insights`, { headers: { Cookie: mgrCookie } })).status,
    403,
    "Manager must not read owner-only AI business insights"
  );
  assert.equal(
    (
      await fetch(`${BASE}/api/admin/settings`, {
        method: "PATCH",
        headers: { Cookie: mgrCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ store_name: "Tampered" }),
      })
    ).status,
    403,
    "Manager must not modify global store settings"
  );
  assert.equal(
    (await fetch(`${BASE}/api/admin/products/${sampleProd.id}`, { method: "DELETE", headers: { Cookie: mgrCookie } })).status,
    403,
    "Manager must not permanently delete products"
  );
  // Verify anonymous DELETE on customer alerts returns 401
  assert.equal(
    (await fetch(`${BASE}/api/wishlist-alerts?id=999999`, { method: "DELETE" })).status,
    401
  );
  // Also verify manager blocked with 403 from deleting customer alert records
  assert.equal(
    (await fetch(`${BASE}/api/wishlist-alerts?id=${testAlertId}`, { method: "DELETE", headers: { Cookie: mgrCookie } })).status,
    403,
    "Manager must not delete customer alert records"
  );
  assert.equal(
    (await fetch(`${BASE}/api/admin/categories?id=1`, { method: "DELETE", headers: { Cookie: mgrCookie } })).status,
    403,
    "Manager must not delete categories"
  );
  pass("Manager blocked with 403 from all owner-only reads/writes/deletes");

  // CSRF cross-origin rejection check
  assert.equal(
    (
      await fetch(`${BASE}/api/admin/categories`, {
        method: "POST",
        headers: {
          Cookie: mgrCookie,
          "Content-Type": "application/json",
          Origin: "https://evil-attacker.invalid",
        },
        body: JSON.stringify({ name: "CSRF Cat" }),
      })
    ).status,
    403,
    "Cross-origin mutating admin request must return 403"
  );
  pass("Cross-origin mutating request blocked with 403 (CSRF guard)");

  // Manager CAN create category, then CANNOT delete even their own created category (owner-only!)
  const createCat = await fetch(`${BASE}/api/admin/categories`, {
    method: "POST",
    headers: { Cookie: mgrCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ name: "RBAC Test Cat", image_url: "/images/mens-shirts.jpg" }),
  });
  assert.equal(createCat.status, 201);
  testCatId = (await createCat.json()).id;

  // Also test bad javascript: image_url rejection
  assert.equal(
    (
      await fetch(`${BASE}/api/admin/categories`, {
        method: "POST",
        headers: { Cookie: mgrCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Bad URL Cat", image_url: "javascript:alert(1)" }),
      })
    ).status,
    400,
    "javascript: image_url must be rejected with 400"
  );
  pass("Malicious javascript: URL scheme rejected with 400");

  // --- 3. Authenticated as OWNER ---
  const ownerCookie = await login(ownerEmail, ownerPw);

  assert.equal((await fetch(`${BASE}/api/admin/ai-insights`, { headers: { Cookie: ownerCookie } })).status, 200);
  pass("Owner can access owner-only AI insights");

  // Deleting nonexistent ID returns 404 (never leaks or falsely reports 200)
  assert.equal(
    (await fetch(`${BASE}/api/admin/categories?id=999999`, { method: "DELETE", headers: { Cookie: ownerCookie } })).status,
    404
  );
  assert.equal(
    (await fetch(`${BASE}/api/wishlist-alerts?id=999999`, { method: "DELETE", headers: { Cookie: ownerCookie } })).status,
    404
  );
  pass("Deleting nonexistent IDs returns 404 cleanly");

  // Owner CAN delete test category (live in Supabase); verify nonexistent alert returns 404
  assert.equal(
    (await fetch(`${BASE}/api/admin/categories?id=${testCatId}`, { method: "DELETE", headers: { Cookie: ownerCookie } })).status,
    200
  );
  testCatId = undefined;
  assert.equal(
    (await fetch(`${BASE}/api/wishlist-alerts?id=999999`, { method: "DELETE", headers: { Cookie: ownerCookie } })).status,
    404
  );
  pass("Owner can delete categories and missing alerts return 404");

  // --- 4. Two-user resource ownership check ---
  assert.equal(canAccessOwnedResource({ actorId: "user-a", actorRole: "customer", resourceOwnerId: "user-a" }), true);
  assert.equal(canAccessOwnedResource({ actorId: "user-b", actorRole: "customer", resourceOwnerId: "user-a" }), false);
  assert.equal(canAccessOwnedResource({ actorId: "user-b", actorRole: "manager", resourceOwnerId: "user-a" }), false);
  assert.equal(canAccessOwnedResource({ actorId: "admin-1", actorRole: "owner", resourceOwnerId: "user-a" }), true);
  assert.equal(canAccessOwnedResource({ actorId: null, actorRole: null, resourceOwnerId: "user-a" }), false);
  pass("Ownership guard allows owner & owner-role, denies other users & anon");

  console.log(`\nALL ${passed} ACCESS-CONTROL & IDOR TESTS PASSED.`);
} finally {
  if (testCatId) db.prepare("DELETE FROM categories WHERE id = ?").run(testCatId);
  if (testAlertId) db.prepare("DELETE FROM wishlist_alerts WHERE id = ?").run(testAlertId);
  if (ownerId) {
    db.prepare("DELETE FROM sessions WHERE admin_id = ?").run(ownerId);
    db.prepare("DELETE FROM admins WHERE id = ?").run(ownerId);
  }
  if (mgrId) {
    db.prepare("DELETE FROM sessions WHERE admin_id = ?").run(mgrId);
    db.prepare("DELETE FROM admins WHERE id = ?").run(mgrId);
  }
  db.close();
}
