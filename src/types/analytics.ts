export interface AutomationEvent {
  eventId: string;
  receivedAt: string;
  source: string;
  department: string;
  action: string;
  priority: string;
  confidence: number;
  summary: string;
  approvalRequired: boolean;
  approvalReason: string;
  suggestedNextStep: string;
  recordType: string;
  customerName: string;
  email: string;
  amount: string;
  amountValue: number;
  rawInput: string;
  module: string;
  moduleAction: string;
  moduleStatus: string;
  approvalStatus: string;
  executionMode: string;
  loggedAt: string;
  fromWebhook?: boolean;
}

export type WidgetId =
  | 'revenue_trends'
  | 'conversion_funnel'
  | 'engagement_metrics'
  | 'department_performance'
  | 'approval_queue'
  | 'event_explorer';

export interface WidgetConfig {
  id: WidgetId;
  title: string;
  subtitle: string;
  span: 'half' | 'full';
  visible: boolean;
}

export type SheetSyncMode = 'sample' | 'oauth' | 'public_csv';

export interface SheetConnectionConfig {
  spreadsheetInput: string;
  spreadsheetId: string;
  gid: string;
  sheetTitle: string;
  autoRefreshIntervalSec: number;
  mode: SheetSyncMode;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: string;
  status?: 'sending' | 'ok' | 'error';
  rawPayload?: unknown;
  syncedEventsCount?: number;
}

export interface ComputedKPIs {
  totalEvents: number;
  totalRevenueValue: number;
  avgConfidencePct: number;
  autonomousRatePct: number;
  pendingApprovalCount: number;
  pendingApprovalValue: number;
  successRatePct: number;
  uniqueCustomers: number;
  uniqueDepartments: number;
  urgentOrHighCount: number;
}
