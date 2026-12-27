export type AgentId =
  | "performance"
  | "fashion_ai"
  | "inventory"
  | "support"
  | "error_monitor"
  | "security_oversight"
  | "seo_assistant"
  | "business_assistant";

export interface AgentDefinition {
  id: AgentId;
  name: string;
  purpose: string;
  optional: boolean;
  defaultEnabled: boolean;
  usesExternalAi: boolean;
  manualRunnable: boolean;
}

export interface AgentStatusSummary extends AgentDefinition {
  enabled: boolean;
  status: "idle" | "running" | "error";
  lastRunAt: string | null;
  lastDurationMs: number;
  completedCount: number;
  failedCount: number;
  estimatedApiCalls: number;
  lastSummary: string;
}

export interface AgentRunRecord {
  id: number;
  agent_id: AgentId;
  trigger_source: string;
  status: "completed" | "failed";
  duration_ms: number;
  summary: string;
  report_json: string | null;
  api_calls: number;
  created_at: string;
}

export interface AgentApprovalRecord {
  id: number;
  agent_id: AgentId;
  action_type: "stock_update" | "seo_description" | "security_review" | "performance_note";
  target_table: string | null;
  target_id: number | null;
  title: string;
  reason: string;
  current_value: string | null;
  proposed_value: string | null;
  payload_json: string | null;
  status: "pending" | "approved" | "rejected";
  reviewed_by: string | null;
  created_at: string;
  reviewed_at: string | null;
}
