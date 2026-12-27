import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { logAdminActivity } from "@/lib/db";
import {
  ensureAgentTables,
  getAgentControlCenterSnapshot,
  runAgentTask,
  setAgentEnabled,
} from "@/lib/agents/manager";
import { AGENT_EXECUTORS } from "@/lib/agents/handlers";
import type { AgentId } from "@/lib/agents/types";
import { supabaseRest, supabaseUpdate } from "@/lib/supabase-admin";

const AGENT_IDS = [
  "performance",
  "fashion_ai",
  "inventory",
  "support",
  "error_monitor",
  "security_oversight",
  "seo_assistant",
  "business_assistant",
] as const;

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("run"),
    agentId: z.enum(AGENT_IDS),
  }),
  z.object({
    action: z.literal("toggle"),
    agentId: z.enum(AGENT_IDS),
    enabled: z.boolean(),
  }),
  z.object({
    action: z.literal("approve"),
    approvalId: z.number().int().positive(),
  }),
  z.object({
    action: z.literal("reject"),
    approvalId: z.number().int().positive(),
  }),
  z.object({
    action: z.literal("resolve_error"),
    errorId: z.number().int().positive(),
  }),
]);

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  try {
    return NextResponse.json(await getAgentControlCenterSnapshot());
  } catch (err) {
    console.error("GET /api/admin/agents error:", err);
    return NextResponse.json({ error: "Could not load Agent Control Center." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid agent action." },
        { status: 400 }
      );
    }

    // Running read-only reports is allowed for owner/manager; toggles & approvals require owner
    const allowedRoles: Array<"owner" | "manager"> =
      parsed.data.action === "run" ? ["owner", "manager"] : ["owner"];
    const guard = await requireRole(req, allowedRoles);
    if (!guard.ok) return guard.response;

    await ensureAgentTables();
    const now = new Date().toISOString();

    if (parsed.data.action === "run") {
      const id = parsed.data.agentId as AgentId;
      const result = await runAgentTask(id, AGENT_EXECUTORS[id], "manual");
      return NextResponse.json({
        ok: result.ok,
        result,
        snapshot: await getAgentControlCenterSnapshot(),
      });
    }

    if (parsed.data.action === "toggle") {
      try {
        await setAgentEnabled(parsed.data.agentId, parsed.data.enabled, guard.admin.name);
      } catch (e) {
        return NextResponse.json(
          { error: e instanceof Error ? e.message : "Could not toggle agent." },
          { status: 400 }
        );
      }
      return NextResponse.json({ ok: true, snapshot: await getAgentControlCenterSnapshot() });
    }

    if (parsed.data.action === "resolve_error") {
      const updated = await supabaseUpdate(
        `app_error_logs?id=eq.${parsed.data.errorId}`,
        { resolved: true }
      );
      if (updated.length === 0) {
        return NextResponse.json({ error: "Error log not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, snapshot: await getAgentControlCenterSnapshot() });
    }

    // Approve / Reject pending human-in-the-loop proposal
    const rows = await supabaseRest<
      Array<{
        id: number;
        agent_id: string;
        action_type: string;
        target_table: string | null;
        target_id: number | null;
        title: string;
        payload_json: Record<string, unknown> | string | null;
        status: string;
      }>
    >(`agent_approvals?select=*&id=eq.${parsed.data.approvalId}&limit=1`);
    const approval = rows[0];

    if (!approval) {
      return NextResponse.json({ error: "Approval request not found." }, { status: 404 });
    }
    if (approval.status !== "pending") {
      return NextResponse.json({ error: "This request has already been reviewed." }, { status: 409 });
    }

    if (parsed.data.action === "reject") {
      await supabaseUpdate(`agent_approvals?id=eq.${approval.id}`, {
        status: "rejected",
        reviewed_by: guard.admin.name,
        reviewed_at: now,
      });
      await logAdminActivity(
        guard.admin.name,
        "agent_approval_rejected",
        `Rejected: ${approval.title}`
      );
      return NextResponse.json({ ok: true, snapshot: await getAgentControlCenterSnapshot() });
    }

    // Apply approved mutation strictly within allowlisted fields
    const payload =
      typeof approval.payload_json === "string"
        ? JSON.parse(approval.payload_json)
        : approval.payload_json || {};
    if (
      approval.action_type === "stock_update" &&
      approval.target_table === "products" &&
      approval.target_id &&
      ["in_stock", "low_stock", "out_of_stock"].includes(String(payload.stock_status))
    ) {
      await supabaseUpdate(`products?id=eq.${approval.target_id}`, {
        stock_status: payload.stock_status,
        updated_at: now,
      });
    } else if (
      approval.action_type === "seo_description" &&
      approval.target_table === "products" &&
      approval.target_id &&
      typeof payload.description === "string" &&
      payload.description.trim().length > 0
    ) {
      await supabaseUpdate(`products?id=eq.${approval.target_id}`, {
        description: payload.description.trim().slice(0, 1200),
        updated_at: now,
      });
    }

    await supabaseUpdate(`agent_approvals?id=eq.${approval.id}`, {
      status: "approved",
      reviewed_by: guard.admin.name,
      reviewed_at: now,
    });
    await logAdminActivity(
      guard.admin.name,
      "agent_approval_approved",
      `Approved: ${approval.title}`
    );

    return NextResponse.json({ ok: true, snapshot: await getAgentControlCenterSnapshot() });
  } catch (err) {
    console.error("POST /api/admin/agents error:", err);
    return NextResponse.json({ error: "Agent operation failed." }, { status: 500 });
  }
}
