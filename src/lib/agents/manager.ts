import { logAdminActivity } from "@/lib/db";
import { supabaseInsertOne, supabaseRest, supabaseUpdate } from "@/lib/supabase-admin";
import type {
  AgentApprovalRecord,
  AgentDefinition,
  AgentId,
  AgentRunRecord,
  AgentStatusSummary,
} from "./types";

export const AGENT_DEFINITIONS: AgentDefinition[] = [
  {
    id: "performance",
    name: "Performance Optimization Agent",
    purpose: "Audits catalog image formats, payload efficiency, Maps embed safety, and bundle health recommendations.",
    optional: true,
    defaultEnabled: true,
    usesExternalAi: false,
    manualRunnable: true,
  },
  {
    id: "fashion_ai",
    name: "AI Fashion Recommendation Agent",
    purpose: "Powers VSR Style AI outfit pairing, occasion styling, colour matching, and recently viewed recommendations from live stock.",
    optional: true,
    defaultEnabled: true,
    usesExternalAi: false,
    manualRunnable: true,
  },
  {
    id: "inventory",
    name: "Inventory Management Agent",
    purpose: "Monitors low-stock and out-of-stock garments and drafts restock approval suggestions without auto-changing stock.",
    optional: true,
    defaultEnabled: true,
    usesExternalAi: false,
    manualRunnable: true,
  },
  {
    id: "support",
    name: "Customer Support Agent",
    purpose: "Verifies showroom contact details, WhatsApp readiness, sizing guidance, and appointment workflows from real store info.",
    optional: true,
    defaultEnabled: true,
    usesExternalAi: false,
    manualRunnable: true,
  },
  {
    id: "error_monitor",
    name: "Application Error Monitoring Agent",
    purpose: "Aggregates sanitized route/application error reports and flags recurring failures for developer review.",
    optional: true,
    defaultEnabled: true,
    usesExternalAi: false,
    manualRunnable: true,
  },
  {
    id: "security_oversight",
    name: "Security Oversight Agent",
    purpose: "Read-only administrative review of auth configuration, session hygiene, RBAC state, and unresolved concerns.",
    optional: false,
    defaultEnabled: true,
    usesExternalAi: false,
    manualRunnable: true,
  },
  {
    id: "seo_assistant",
    name: "SEO Assistant Agent",
    purpose: "Audits product descriptions, alt-text, and Ongole local SEO metadata; queues draft improvements for admin approval.",
    optional: true,
    defaultEnabled: true,
    usesExternalAi: false,
    manualRunnable: true,
  },
  {
    id: "business_assistant",
    name: "Admin Business Assistant",
    purpose: "Generates factual daily showroom summaries covering enquiries, wishlists, views, inventory health, and CSV exports.",
    optional: true,
    defaultEnabled: true,
    usesExternalAi: false,
    manualRunnable: true,
  },
];

interface AgentConfigRow {
  agent_id: string;
  enabled: boolean;
  status: string;
  last_run_at: string | null;
  last_duration_ms: number;
  completed_count: number;
  failed_count: number;
  estimated_api_calls: number;
  last_summary: string | null;
}

let tablesReady = false;

export async function ensureAgentTables(): Promise<void> {
  if (tablesReady) return;
  try {
    const existing = await supabaseRest<Array<{ agent_id: string }>>(
      "agent_configs?select=agent_id"
    );
    const have = new Set(existing.map((r) => r.agent_id));
    const missing = AGENT_DEFINITIONS.filter((d) => !have.has(d.id)).map((def) => ({
      agent_id: def.id,
      enabled: def.defaultEnabled,
      status: "idle",
      last_duration_ms: 0,
      completed_count: 0,
      failed_count: 0,
      estimated_api_calls: 0,
    }));
    if (missing.length > 0) {
      await supabaseRest("agent_configs?on_conflict=agent_id", {
        method: "POST",
        headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
        body: JSON.stringify(missing),
      });
    }
    tablesReady = true;
  } catch (err) {
    console.error("ensureAgentTables error:", err);
  }
}

export async function isAgentEnabled(agentId: AgentId): Promise<boolean> {
  await ensureAgentTables();
  const rows = await supabaseRest<Array<{ enabled: boolean }>>(
    `agent_configs?select=enabled&agent_id=eq.${encodeURIComponent(agentId)}&limit=1`
  );
  return rows[0] ? Boolean(rows[0].enabled) : true;
}

export async function setAgentEnabled(
  agentId: AgentId,
  enabled: boolean,
  actorName: string
): Promise<void> {
  await ensureAgentTables();
  const def = AGENT_DEFINITIONS.find((d) => d.id === agentId);
  if (!def) throw new Error("Unknown agent.");
  if (!def.optional && !enabled) {
    throw new Error("Core security oversight agent cannot be disabled.");
  }
  await supabaseUpdate(`agent_configs?agent_id=eq.${encodeURIComponent(agentId)}`, {
    enabled,
  });
  await logAdminActivity(
    actorName,
    "agent_toggle",
    `${enabled ? "Enabled" : "Disabled"} ${def.name}`
  );
}

export async function createApprovalIfUnique(params: {
  agentId: AgentId;
  actionType: "stock_update" | "seo_description" | "security_review" | "performance_note";
  targetTable?: string;
  targetId?: number | null;
  title: string;
  reason: string;
  currentValue?: string;
  proposedValue?: string;
  payload?: Record<string, unknown>;
}): Promise<boolean> {
  await ensureAgentTables();
  const existing = await supabaseRest<Array<{ id: number }>>(
    `agent_approvals?select=id&agent_id=eq.${encodeURIComponent(params.agentId)}&action_type=eq.${encodeURIComponent(params.actionType)}&title=eq.${encodeURIComponent(params.title)}&status=eq.pending&limit=1`
  );
  if (existing.length > 0) return false;

  await supabaseInsertOne("agent_approvals", {
    agent_id: params.agentId,
    action_type: params.actionType,
    target_table: params.targetTable ?? null,
    target_id: params.targetId ?? null,
    title: params.title,
    reason: params.reason,
    current_value: params.currentValue ?? null,
    proposed_value: params.proposedValue ?? null,
    payload_json: params.payload ?? null,
    status: "pending",
  });
  return true;
}

export async function logSanitizedAppError(
  source: string,
  route: string | null,
  message: string
): Promise<void> {
  await ensureAgentTables();
  const cleanSource = source.slice(0, 40);
  const cleanMsg = message.replace(/\s+/g, " ").trim().slice(0, 240);
  const cleanRoute = (route || "/").split("?")[0].slice(0, 120);
  const now = new Date().toISOString();

  const existing = await supabaseRest<Array<{ id: number; occurrences: number }>>(
    `app_error_logs?select=id,occurrences&source=eq.${encodeURIComponent(cleanSource)}&route=eq.${encodeURIComponent(cleanRoute)}&message=eq.${encodeURIComponent(cleanMsg)}&resolved=eq.false&limit=1`
  );

  if (existing[0]) {
    await supabaseUpdate(`app_error_logs?id=eq.${existing[0].id}`, {
      occurrences: (existing[0].occurrences || 0) + 1,
      last_seen_at: now,
    });
    return;
  }

  await supabaseInsertOne("app_error_logs", {
    source: cleanSource,
    route: cleanRoute,
    message: cleanMsg,
    occurrences: 1,
    last_seen_at: now,
    resolved: false,
  });
}

// Lightweight in-process concurrency limiter & deduplicator (max 2 concurrent tasks)
const MAX_CONCURRENT = 2;
const TASK_TIMEOUT_MS = 8000;
let activeCount = 0;
const inFlight = new Map<
  AgentId,
  Promise<{ ok: boolean; summary: string; durationMs: number; report: Record<string, unknown> }>
>();

async function bumpAgentStats(
  agentId: AgentId,
  patch: {
    status: string;
    durationMs: number;
    summary: string;
    completedDelta?: number;
    failedDelta?: number;
    apiCallsDelta?: number;
  }
) {
  const rows = await supabaseRest<AgentConfigRow[]>(
    `agent_configs?select=*&agent_id=eq.${encodeURIComponent(agentId)}&limit=1`
  );
  const current = rows[0];
  await supabaseUpdate(`agent_configs?agent_id=eq.${encodeURIComponent(agentId)}`, {
    status: patch.status,
    last_run_at: new Date().toISOString(),
    last_duration_ms: Math.max(0, Math.round(patch.durationMs)),
    completed_count: (current?.completed_count || 0) + (patch.completedDelta || 0),
    failed_count: (current?.failed_count || 0) + (patch.failedDelta || 0),
    estimated_api_calls: (current?.estimated_api_calls || 0) + (patch.apiCallsDelta || 0),
    last_summary: patch.summary.slice(0, 240),
  });
}

export async function recordLightweightEventRun(
  agentId: AgentId,
  triggerSource: string,
  durationMs: number,
  summary: string,
  apiCalls = 0
): Promise<void> {
  try {
    await ensureAgentTables();
    const ms = Math.max(0, Math.round(durationMs));
    await bumpAgentStats(agentId, {
      status: "idle",
      durationMs: ms,
      summary,
      completedDelta: 1,
      apiCallsDelta: apiCalls,
    });
    await supabaseInsertOne("agent_runs", {
      agent_id: agentId,
      trigger_source: triggerSource,
      status: "completed",
      duration_ms: ms,
      summary: summary.slice(0, 240),
      api_calls: apiCalls,
    });
  } catch {
    // Telemetry must never interrupt customer requests
  }
}

export async function runAgentTask(
  agentId: AgentId,
  executor: () => Promise<{ summary: string; report: Record<string, unknown>; apiCalls?: number }>,
  triggerSource = "manual"
): Promise<{ ok: boolean; summary: string; durationMs: number; report: Record<string, unknown> }> {
  await ensureAgentTables();

  const existingPromise = inFlight.get(agentId);
  if (existingPromise) return existingPromise;

  if (!(await isAgentEnabled(agentId))) {
    return {
      ok: false,
      summary: "Agent is currently disabled by administrator.",
      durationMs: 0,
      report: { skipped: true },
    };
  }

  if (activeCount >= MAX_CONCURRENT) {
    return {
      ok: false,
      summary: "Agent Manager busy (max concurrent tasks reached). Please retry in a moment.",
      durationMs: 0,
      report: { rateLimited: true },
    };
  }

  const started = Date.now();
  activeCount += 1;
  await supabaseUpdate(`agent_configs?agent_id=eq.${encodeURIComponent(agentId)}`, {
    status: "running",
  }).catch(() => {});

  const taskPromise = (async () => {
    try {
      const result = await Promise.race([
        executor(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Agent task timed out.")), TASK_TIMEOUT_MS)
        ),
      ]);
      const durationMs = Date.now() - started;
      const apiCalls = result.apiCalls ?? 0;

      await bumpAgentStats(agentId, {
        status: "idle",
        durationMs,
        summary: result.summary,
        completedDelta: 1,
        apiCallsDelta: apiCalls,
      });

      await supabaseInsertOne("agent_runs", {
        agent_id: agentId,
        trigger_source: triggerSource,
        status: "completed",
        duration_ms: durationMs,
        summary: result.summary.slice(0, 240),
        report_json: result.report,
        api_calls: apiCalls,
      });

      return { ok: true, summary: result.summary, durationMs, report: result.report };
    } catch (err) {
      const durationMs = Date.now() - started;
      const msg = err instanceof Error ? err.message : "Agent task failed.";

      await bumpAgentStats(agentId, {
        status: "error",
        durationMs,
        summary: msg,
        failedDelta: 1,
      }).catch(() => {});

      await supabaseInsertOne("agent_runs", {
        agent_id: agentId,
        trigger_source: triggerSource,
        status: "failed",
        duration_ms: durationMs,
        summary: msg.slice(0, 240),
        api_calls: 0,
      }).catch(() => {});

      return { ok: false, summary: msg, durationMs, report: { error: msg } };
    } finally {
      activeCount -= 1;
      inFlight.delete(agentId);
    }
  })();

  inFlight.set(agentId, taskPromise);
  return taskPromise;
}

export async function getAgentControlCenterSnapshot() {
  await ensureAgentTables();

  const [cfgRows, recentRuns, approvalRows, errorRows] = await Promise.all([
    supabaseRest<AgentConfigRow[]>("agent_configs?select=*"),
    supabaseRest<AgentRunRecord[]>("agent_runs?select=*&order=id.desc&limit=25"),
    supabaseRest<AgentApprovalRecord[]>("agent_approvals?select=*&order=id.desc&limit=40"),
    supabaseRest<
      Array<{
        id: number;
        source: string;
        route: string | null;
        message: string;
        occurrences: number;
        last_seen_at: string;
        resolved: boolean;
      }>
    >("app_error_logs?select=*&order=resolved.asc,id.desc&limit=25"),
  ]);

  const cfgMap = new Map(cfgRows.map((r) => [r.agent_id, r]));

  const agents: AgentStatusSummary[] = AGENT_DEFINITIONS.map((def) => {
    const c = cfgMap.get(def.id);
    return {
      ...def,
      enabled: c ? Boolean(c.enabled) : def.defaultEnabled,
      status: (c?.status as AgentStatusSummary["status"]) || "idle",
      lastRunAt: c?.last_run_at || null,
      lastDurationMs: c?.last_duration_ms || 0,
      completedCount: c?.completed_count || 0,
      failedCount: c?.failed_count || 0,
      estimatedApiCalls: c?.estimated_api_calls || 0,
      lastSummary: c?.last_summary || "Ready — runs on demand or event.",
    };
  });

  // Ensure pending approvals appear first
  const approvals = [...approvalRows].sort((a, b) => {
    const ap = a.status === "pending" ? 0 : 1;
    const bp = b.status === "pending" ? 0 : 1;
    if (ap !== bp) return ap - bp;
    return Number(b.id) - Number(a.id);
  });

  // Normalize JSON fields if UI expects string or object
  const normalizedRuns = recentRuns.map((r) => ({
    ...r,
    report_json:
      r.report_json && typeof r.report_json === "object"
        ? JSON.stringify(r.report_json)
        : r.report_json,
  }));

  const normalizedApprovals = approvals.map((a) => ({
    ...a,
    payload_json:
      a.payload_json && typeof a.payload_json === "object"
        ? JSON.stringify(a.payload_json)
        : a.payload_json,
  }));

  const totalApiCalls = agents.reduce((sum, a) => sum + a.estimatedApiCalls, 0);
  const externalAiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());

  return {
    agents,
    recentRuns: normalizedRuns,
    approvals: normalizedApprovals,
    errors: errorRows.map((e) => ({ ...e, resolved: e.resolved ? 1 : 0 })),
    costEstimate: {
      mode: externalAiConfigured
        ? "Hybrid (Local rules + optional Gemini API)"
        : "Local Deterministic Rules Only",
      totalApiCalls,
      estimatedMonthlyUsd: externalAiConfigured
        ? "< $1–5 (capped by AI_DAILY_BUDGET_CALLS)"
        : "$0.00",
      externalAiConfigured,
    },
  };
}
