"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  Loader2,
  Play,
  Power,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import type {
  AgentApprovalRecord,
  AgentId,
  AgentRunRecord,
  AgentStatusSummary,
} from "@/lib/agents/types";

interface Snapshot {
  agents: AgentStatusSummary[];
  recentRuns: AgentRunRecord[];
  approvals: AgentApprovalRecord[];
  errors: Array<{
    id: number;
    source: string;
    route: string | null;
    message: string;
    occurrences: number;
    last_seen_at: string;
    resolved: number;
  }>;
  costEstimate: {
    mode: string;
    totalApiCalls: number;
    estimatedMonthlyUsd: string;
    externalAiConfigured: boolean;
  };
}

export function AgentControlCenter({
  pushToast,
  onCatalogChanged,
}: {
  pushToast: (msg: string, tone?: "gold" | "emerald" | "rose") => void;
  onCatalogChanged?: () => void;
}) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [lastReport, setLastReport] = useState<{
    agentName: string;
    summary: string;
    report: Record<string, unknown>;
  } | null>(null);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/agents");
      if (res.ok) {
        setSnapshot(await res.json());
      } else {
        pushToast("Could not load Agent Control Center", "rose");
      }
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    loadSnapshot();
  }, [loadSnapshot]);

  const runAgent = async (agent: AgentStatusSummary) => {
    setBusyId(`run:${agent.id}`);
    try {
      const res = await fetch("/api/admin/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run", agentId: agent.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || "Agent run failed", "rose");
        return;
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      if (data.result) {
        setLastReport({
          agentName: agent.name,
          summary: data.result.summary,
          report: data.result.report || {},
        });
        pushToast(
          data.ok ? `${agent.name} completed` : data.result.summary,
          data.ok ? "emerald" : "rose"
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const toggleAgent = async (agent: AgentStatusSummary) => {
    setBusyId(`tog:${agent.id}`);
    try {
      const res = await fetch("/api/admin/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle",
          agentId: agent.id as AgentId,
          enabled: !agent.enabled,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || "Could not update agent state", "rose");
        return;
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      pushToast(
        `${agent.name} ${!agent.enabled ? "enabled" : "disabled"}`,
        "gold"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleApproval = async (approvalId: number, decision: "approve" | "reject") => {
    setBusyId(`app:${approvalId}`);
    try {
      const res = await fetch("/api/admin/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: decision, approvalId }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || "Could not process approval", "rose");
        return;
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      pushToast(
        decision === "approve" ? "Approved & applied safely" : "Proposal rejected",
        decision === "approve" ? "emerald" : "gold"
      );
      if (decision === "approve") onCatalogChanged?.();
    } finally {
      setBusyId(null);
    }
  };

  const resolveError = async (errorId: number) => {
    setBusyId(`err:${errorId}`);
    try {
      const res = await fetch("/api/admin/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resolve_error", errorId }),
      });
      const data = await res.json();
      if (res.ok && data.snapshot) {
        setSnapshot(data.snapshot);
        pushToast("Error marked resolved", "emerald");
      }
    } finally {
      setBusyId(null);
    }
  };

  const exportAgentReportCsv = () => {
    if (!snapshot) return;
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["Agent", "Enabled", "Status", "Completed", "Failed", "Last Duration (ms)", "API Calls", "Last Summary"];
    const rows = snapshot.agents.map((a) =>
      [a.name, a.enabled ? "Yes" : "No", a.status, a.completedCount, a.failedCount, a.lastDurationMs, a.estimatedApiCalls, a.lastSummary]
        .map(esc)
        .join(",")
    );
    const csv = [header.map(esc).join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vsr-agent-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !snapshot) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-44 rounded-2xl skeleton-gold" />
        ))}
      </div>
    );
  }

  if (!snapshot) return null;

  const pendingApprovals = snapshot.approvals.filter((a) => a.status === "pending");
  const activeAgents = snapshot.agents.filter((a) => a.enabled).length;
  const totalCompleted = snapshot.agents.reduce((s, a) => s + a.completedCount, 0);
  const openErrors = snapshot.errors.filter((e) => !e.resolved);

  return (
    <div className="space-y-6">
      {/* Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl text-gold-gradient flex items-center gap-2">
            <Bot className="h-6 w-6 text-[#d4af37]" />
            Agent Control Center
          </h2>
          <p className="mt-1 text-xs text-[#9fb0cc]">
            Event-driven, human-in-the-loop automation • {snapshot.costEstimate.mode}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportAgentReportCsv}
            className="btn-outline-gold inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export Report
          </button>
          <button
            type="button"
            onClick={loadSnapshot}
            className="btn-gold-shimmer inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.12em] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#9fb0cc]">Active Agents</p>
          <p className="mt-2 font-display text-2xl text-gold-gradient">
            {activeAgents} / {snapshot.agents.length}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#9fb0cc]">Completed Runs</p>
          <p className="mt-2 font-display text-2xl text-emerald-300">{totalCompleted}</p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#9fb0cc]">Pending Approvals</p>
          <p className="mt-2 font-display text-2xl text-amber-300">{pendingApprovals.length}</p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#9fb0cc]">Est. Monthly AI Cost</p>
          <p className="mt-2 font-display text-xl text-[#f3dc94]">
            {snapshot.costEstimate.estimatedMonthlyUsd}
          </p>
          <p className="text-[10px] text-[#8d9eb8]">{snapshot.costEstimate.totalApiCalls} external calls</p>
        </div>
      </div>

      {/* Pending Human Approvals */}
      <div className="glass-panel rounded-2xl border-[#d4af37]/30 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg text-[#faf7f0] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#d4af37]" />
            Pending Approval Queue ({pendingApprovals.length})
          </h3>
          <span className="text-[10px] uppercase tracking-[0.16em] text-[#9fb0cc]">
            Human Approval Required
          </span>
        </div>

        {pendingApprovals.length === 0 ? (
          <p className="py-4 text-center text-xs text-[#9e988c]">
            All clear — no pending stock, SEO, or oversight proposals right now. Run Inventory or SEO agents to scan.
          </p>
        ) : (
          <div className="space-y-3">
            {pendingApprovals.map((app) => (
              <div
                key={app.id}
                className="rounded-xl border border-[#d4af37]/25 bg-[#091122]/85 p-4 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[#d4af37]">
                      {app.agent_id.replace(/_/g, " ")} • {app.action_type.replace(/_/g, " ")}
                    </span>
                    <h4 className="font-medium text-sm text-[#faf7f0] mt-0.5">{app.title}</h4>
                    <p className="text-xs text-[#a5b4cf] mt-0.5">{app.reason}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === `app:${app.id}`}
                      onClick={() => handleApproval(app.id, "approve")}
                      className="btn-gold-shimmer inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-[11px] uppercase cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === `app:${app.id}`}
                      onClick={() => handleApproval(app.id, "reject")}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/10 px-3.5 py-2 text-[11px] uppercase text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>
                {(app.current_value || app.proposed_value) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-white/10 text-[11px]">
                    <div className="rounded-lg bg-white/[0.03] p-2">
                      <span className="text-[#8e9bb3] block mb-0.5">Current:</span>
                      <span className="text-[#d4dbe8]">{app.current_value || "—"}</span>
                    </div>
                    <div className="rounded-lg bg-emerald-500/8 border border-emerald-400/20 p-2">
                      <span className="text-emerald-300 block mb-0.5">Proposed:</span>
                      <span className="text-emerald-100">{app.proposed_value || "—"}</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Latest Manual Report Preview */}
      {lastReport && (
        <div className="glass-panel rounded-2xl border-[#d4af37]/40 p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base text-[#f3dc94]">
              Latest Report — {lastReport.agentName}
            </h3>
            <button
              type="button"
              onClick={() => setLastReport(null)}
              className="text-xs text-[#9e988c] hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>
          <p className="text-xs text-[#e5ebf5]">{lastReport.summary}</p>
          <pre className="max-h-56 overflow-auto rounded-xl bg-[#050912] p-3 text-[11px] text-[#bfd0eb]">
            {JSON.stringify(lastReport.report, null, 2)}
          </pre>
        </div>
      )}

      {/* 8 Agent Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {snapshot.agents.map((agent) => {
          const running = busyId === `run:${agent.id}` || agent.status === "running";
          return (
            <div
              key={agent.id}
              className={`glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 border transition-colors ${
                agent.enabled ? "border-[#d4af37]/25" : "border-white/10 opacity-70"
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base text-[#faf7f0]">{agent.name}</h3>
                    <span
                      className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                        !agent.enabled
                          ? "bg-white/10 text-[#9e988c]"
                          : agent.status === "error"
                          ? "bg-rose-500/20 text-rose-300"
                          : agent.status === "running"
                          ? "bg-sky-500/20 text-sky-300"
                          : "bg-emerald-500/18 text-emerald-300"
                      }`}
                    >
                      <Activity className="h-2.5 w-2.5" />
                      {!agent.enabled ? "Disabled" : agent.status}
                    </span>
                  </div>
                  {agent.optional && (
                    <button
                      type="button"
                      disabled={busyId === `tog:${agent.id}`}
                      onClick={() => toggleAgent(agent)}
                      title={agent.enabled ? "Disable agent" : "Enable agent"}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[10px] uppercase cursor-pointer ${
                        agent.enabled
                          ? "border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/10"
                          : "border-white/15 text-[#b4ab98] hover:border-[#d4af37]"
                      }`}
                    >
                      <Power className="h-3 w-3" /> {agent.enabled ? "On" : "Off"}
                    </button>
                  )}
                </div>

                <p className="text-xs text-[#a8b6cf] leading-relaxed">{agent.purpose}</p>
                <p className="rounded-xl bg-[#070d1b] px-3 py-2 text-[11px] text-[#dbe4f3]">
                  {agent.lastSummary}
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-[#90a0bd]">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-400" /> {agent.completedCount} ok
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3 text-rose-400" /> {agent.failedCount} fail
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Cpu className="h-3 w-3 text-[#d4af37]" /> {agent.lastDurationMs} ms
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-sky-400" />
                    {agent.lastRunAt ? new Date(agent.lastRunAt).toLocaleString("en-IN") : "Never"}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={!agent.enabled || running}
                  onClick={() => runAgent(agent)}
                  className="btn-outline-gold flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] disabled:opacity-45 cursor-pointer"
                >
                  {running ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Running...
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" /> Run Manually
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Application Error Reports */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <h3 className="font-display text-lg text-[#faf7f0] flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-300" />
          Application Error Reports ({openErrors.length} open)
        </h3>
        {openErrors.length === 0 ? (
          <p className="py-4 text-center text-xs text-[#9e988c]">
            No unresolved runtime or route errors reported.
          </p>
        ) : (
          <div className="divide-y divide-white/8">
            {openErrors.map((err) => (
              <div key={err.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 text-xs">
                <div className="min-w-0">
                  <p className="text-rose-200 font-medium break-words">{err.message}</p>
                  <p className="text-[11px] text-[#90a0bd]">
                    {err.source} • route: {err.route || "/"} • {err.occurrences}× • last seen{" "}
                    {new Date(err.last_seen_at).toLocaleString("en-IN")}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyId === `err:${err.id}`}
                  onClick={() => resolveError(err.id)}
                  className="shrink-0 rounded-lg border border-emerald-400/35 px-3 py-1.5 text-[10px] uppercase text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
                >
                  Mark Resolved
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Task History */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <h3 className="font-display text-lg text-[#faf7f0]">Recent Agent Task History</h3>
        {snapshot.recentRuns.length === 0 ? (
          <p className="py-4 text-center text-xs text-[#9e988c]">
            Run any agent above or trigger a storefront event to populate execution history.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-white/10 text-[10px] uppercase tracking-[0.16em] text-[#d4af37]">
                <tr>
                  <th className="py-2 pr-3">Agent</th>
                  <th className="py-2 pr-3">Trigger</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Duration</th>
                  <th className="py-2 pr-3">Summary</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {snapshot.recentRuns.map((run) => (
                  <tr key={run.id}>
                    <td className="py-2.5 pr-3 text-[#f3dc94] whitespace-nowrap">
                      {run.agent_id.replace(/_/g, " ")}
                    </td>
                    <td className="py-2.5 pr-3 text-[#9fb0cc]">{run.trigger_source}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] uppercase ${
                          run.status === "completed"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {run.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-[#b4ab98] whitespace-nowrap">{run.duration_ms} ms</td>
                    <td className="py-2.5 pr-3 text-[#e0e6f0] max-w-xs truncate">{run.summary}</td>
                    <td className="py-2.5 text-[#90a0bd] whitespace-nowrap">
                      {new Date(run.created_at).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
