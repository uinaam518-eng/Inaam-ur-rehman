import { AutomationEvent, ComputedKPIs, WidgetConfig } from '../types/analytics';

export const DEFAULT_WIDGETS: WidgetConfig[] = [
  {
    id: 'revenue_trends',
    title: 'Revenue & Pipeline Value Trends',
    subtitle: 'Transaction volume and deal value across timeline & departments',
    span: 'half',
    visible: true,
  },
  {
    id: 'conversion_funnel',
    title: 'Automation Conversion Funnel',
    subtitle: 'Stage-by-stage progression from ingestion to verified module completion',
    span: 'half',
    visible: true,
  },
  {
    id: 'engagement_metrics',
    title: 'Engagement, Confidence & Execution Mix',
    subtitle: 'Channel intake distribution, AI confidence calibration, and autonomy split',
    span: 'half',
    visible: true,
  },
  {
    id: 'department_performance',
    title: 'Department & Module Performance',
    subtitle: 'Operational throughput, priority load, and status across target systems',
    span: 'half',
    visible: true,
  },
  {
    id: 'approval_queue',
    title: 'Human-in-the-Loop Governance Queue',
    subtitle: 'Flagged high-value or policy-gated records awaiting sign-off',
    span: 'full',
    visible: true,
  },
  {
    id: 'event_explorer',
    title: 'Live Automation Ledger (All 22 Schema Metrics)',
    subtitle: 'Complete searchable telemetry table synced with Google Sheets and webhook updates',
    span: 'full',
    visible: true,
  },
];

export const INITIAL_CSV_DATA = `eventId,receivedAt,source,department,action,priority,confidence,summary,approvalRequired,approvalReason,suggestedNextStep,recordType,customerName,email,amount,rawInput,module,moduleAction,moduleStatus,approvalStatus,executionMode,loggedAt
evt_20261209_001,2026-12-09 09:14:22,Webhook - HubSpot,Sales,create_quote,High,0.94,Enterprise prospect requested an annual license quote for 50 seats with onboarding support.,TRUE,Discount exceeds 15% standard sales rep threshold,Route to VP of Sales for discount approval before sending PDF quote.,Deal,Elena Vance,elena.vance@northstar-logistics.example,"$24,500.00","Hi team, we'd like to move forward with 50 seats for Northstar Logistics if we can lock in a 20% annual discount.",CRM,update_deal_stage,Success,Pending,Human-in-the-Loop,2026-12-09 09:14:25
evt_20261209_002,2026-12-09 09:42:10,Email - AP Inbox,Finance,process_invoice,Medium,0.98,Vendor invoice #INV-8842 matched against PO-4410 with zero line-item discrepancies.,FALSE,"Within auto-approval limit ($5,000) and PO matched",Schedule ACH payment for net-30 due date.,Invoice,Marcus Thorne,billing@cloudscale-infra.example,"$3,250.00","Attached is Invoice #INV-8842 for Q4 cloud infrastructure hosting services totaling $3,250.00.",ERP,post_payable,Success,Auto-Approved,Autonomous,2026-12-09 09:42:13
evt_20261209_003,2026-12-09 10:05:48,Zendesk Ticket,Customer Support,issue_refund,Urgent,0.87,Customer reported duplicate subscription charge on December renewal and requested immediate refund.,TRUE,Refunds over $250 require billing supervisor verification,Verify Stripe charge IDs and approve duplicate charge refund.,Ticket,Priya Nair,priya.nair@brightwave-media.example,$499.00,I was billed twice for our Pro Plan renewal today ($499 x 2). Please refund the duplicate charge ASAP.,Support,escalate_billing_ticket,Pending Review,Pending,Human-in-the-Loop,2026-12-09 10:05:51
evt_20261209_004,2026-12-09 10:30:15,Slack - #hr-requests,HR,onboard_employee,Medium,0.96,New hire onboarding triggered for Senior Product Designer starting December 15.,FALSE,Standard pre-approved onboarding workflow,Confirm IT laptop shipment tracking number.,Employee,David Chen,david.chen@internal-staff.example,$0.00,"Please initiate onboarding for David Chen (Senior Product Designer), start date 2026-12-15, remote US.",HRIS,provision_accounts,Success,Auto-Approved,Autonomous,2026-12-09 10:30:19
evt_20261209_005,2026-12-09 11:12:04,Shopify Webhook,Inventory,reorder_stock,High,0.91,SKU-4092 stock dropped below safety threshold due to Marketing holiday campaign surge.,TRUE,"Purchase order exceeds $10,000 automated reorder cap",Approve expedited PO with supplier and pause paid ads if lead time > 5 days.,PurchaseOrder,Sofia Martinez,ops@apex-supply.example,"$12,800.00",Alert: SKU-4092 (Wireless Sensor Pro) remaining inventory is 18 units. 7-day forecast demand: 240 units.,Inventory,draft_purchase_order,Awaiting Approval,Pending,Semi-Autonomous,2026-12-09 11:12:07`;

export function parseCurrencyAmount(raw: unknown): { formatted: string; value: number } {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return {
      value: raw,
      formatted: raw.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
    };
  }
  const str = String(raw ?? '').trim();
  if (!str) return { formatted: '$0.00', value: 0 };
  const cleaned = str.replace(/[^0-9.-]+/g, '');
  const num = Number.parseFloat(cleaned);
  const safe = Number.isFinite(num) ? num : 0;
  return {
    value: safe,
    formatted: str.startsWith('$') ? str : safe.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
  };
}

export function parseConfidence(raw: unknown): number {
  const num = typeof raw === 'number' ? raw : Number.parseFloat(String(raw ?? '0').replace('%', ''));
  if (!Number.isFinite(num)) return 0;
  // Support either 0.94 or 94
  return num > 1 ? Math.min(1, num / 100) : Math.max(0, num);
}

export function parseBoolean(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw;
  const normalized = String(raw ?? '').trim().toLowerCase();
  return normalized === 'true' || normalized === 'yes' || normalized === '1';
}

export function parseCsvToRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

const CANONICAL_KEYS = [
  'eventId',
  'receivedAt',
  'source',
  'department',
  'action',
  'priority',
  'confidence',
  'summary',
  'approvalRequired',
  'approvalReason',
  'suggestedNextStep',
  'recordType',
  'customerName',
  'email',
  'amount',
  'rawInput',
  'module',
  'moduleAction',
  'moduleStatus',
  'approvalStatus',
  'executionMode',
  'loggedAt',
] as const;

function normalizeHeaderName(header: string): string {
  return header.trim().replace(/[\s_-]+/g, '').toLowerCase();
}

export function normalizeRecordObject(
  record: Record<string, unknown>,
  index: number,
  fromWebhook = false
): AutomationEvent {
  const lookup = new Map<string, unknown>();
  for (const [k, v] of Object.entries(record)) {
    lookup.set(normalizeHeaderName(k), v);
  }

  const getVal = (key: string): string => {
    const val = lookup.get(normalizeHeaderName(key));
    return val === undefined || val === null ? '' : String(val).trim();
  };

  const amountParsed = parseCurrencyAmount(lookup.get('amount') ?? getVal('amount'));
  const confParsed = parseConfidence(lookup.get('confidence') ?? getVal('confidence'));

  const nowIso = new Date().toISOString().replace('T', ' ').slice(0, 19);

  return {
    eventId: getVal('eventId') || `evt_live_${Date.now()}_${index + 1}`,
    receivedAt: getVal('receivedAt') || nowIso,
    source: getVal('source') || 'Webhook',
    department: getVal('department') || 'Operations',
    action: getVal('action') || 'process_event',
    priority: getVal('priority') || 'Medium',
    confidence: confParsed,
    summary: getVal('summary') || getVal('rawInput') || 'Automated business event processed.',
    approvalRequired: parseBoolean(lookup.get('approvalRequired') ?? getVal('approvalRequired')),
    approvalReason: getVal('approvalReason') || 'Standard policy check',
    suggestedNextStep: getVal('suggestedNextStep') || 'Monitor execution',
    recordType: getVal('recordType') || 'Event',
    customerName: getVal('customerName') || 'System Account',
    email: getVal('email') || 'n/a',
    amount: amountParsed.formatted,
    amountValue: amountParsed.value,
    rawInput: getVal('rawInput') || getVal('summary') || '',
    module: getVal('module') || 'Core',
    moduleAction: getVal('moduleAction') || 'sync_record',
    moduleStatus: getVal('moduleStatus') || 'Success',
    approvalStatus: getVal('approvalStatus') || 'Auto-Approved',
    executionMode: getVal('executionMode') || 'Autonomous',
    loggedAt: getVal('loggedAt') || nowIso,
    fromWebhook,
  };
}

export function parseRowsToEvents(rows: string[][]): AutomationEvent[] {
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  const normalizedHeaderSet = new Set(headers.map(normalizeHeaderName));

  // Verify at least a couple of schema headers match; if headerless, map positionally
  const hasKnownHeaders =
    normalizedHeaderSet.has('eventid') ||
    normalizedHeaderSet.has('department') ||
    normalizedHeaderSet.has('summary') ||
    normalizedHeaderSet.has('amount');

  const dataRows = hasKnownHeaders ? rows.slice(1) : rows;

  return dataRows
    .filter((row) => row.some((c) => c.trim() !== ''))
    .map((row, idx) => {
      const obj: Record<string, unknown> = {};
      if (hasKnownHeaders) {
        headers.forEach((h, colIdx) => {
          if (h) obj[h] = row[colIdx] ?? '';
        });
      } else {
        CANONICAL_KEYS.forEach((key, colIdx) => {
          obj[key] = row[colIdx] ?? '';
        });
      }
      return normalizeRecordObject(obj, idx, false);
    });
}

export function getSampleEvents(): AutomationEvent[] {
  return parseRowsToEvents(parseCsvToRows(INITIAL_CSV_DATA));
}

function isLikelyEventObject(obj: unknown): obj is Record<string, unknown> {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const keys = Object.keys(obj as Record<string, unknown>).map((k) => normalizeHeaderName(k));
  const matches = [
    'eventid',
    'department',
    'action',
    'modulestatus',
    'approvalstatus',
    'executionmode',
    'customername',
    'recordtype',
  ].filter((k) => keys.includes(k));
  return matches.length >= 2;
}

export function extractEventsFromWebhookPayload(payload: unknown): AutomationEvent[] {
  const found: AutomationEvent[] = [];

  const scan = (node: unknown) => {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(scan);
      return;
    }
    if (typeof node === 'object') {
      const rec = node as Record<string, unknown>;
      if (isLikelyEventObject(rec)) {
        found.push(normalizeRecordObject(rec, found.length, true));
        return;
      }
      for (const val of Object.values(rec)) {
        if (val && typeof val === 'object') {
          scan(val);
        }
      }
    }
  };

  scan(payload);
  return found;
}

export function computeKPIs(events: AutomationEvent[]): ComputedKPIs {
  const totalEvents = events.length;
  if (totalEvents === 0) {
    return {
      totalEvents: 0,
      totalRevenueValue: 0,
      avgConfidencePct: 0,
      autonomousRatePct: 0,
      pendingApprovalCount: 0,
      pendingApprovalValue: 0,
      successRatePct: 0,
      uniqueCustomers: 0,
      uniqueDepartments: 0,
      urgentOrHighCount: 0,
    };
  }

  let totalRevenueValue = 0;
  let confidenceSum = 0;
  let autonomousCount = 0;
  let pendingApprovalCount = 0;
  let pendingApprovalValue = 0;
  let successCount = 0;
  let urgentOrHighCount = 0;

  const customers = new Set<string>();
  const departments = new Set<string>();

  for (const ev of events) {
    totalRevenueValue += ev.amountValue;
    confidenceSum += ev.confidence;

    if (ev.executionMode.toLowerCase() === 'autonomous') {
      autonomousCount++;
    }
    if (ev.approvalStatus.toLowerCase().includes('pending') || (ev.approvalRequired && ev.approvalStatus.toLowerCase() !== 'auto-approved' && ev.approvalStatus.toLowerCase() !== 'approved')) {
      pendingApprovalCount++;
      pendingApprovalValue += ev.amountValue;
    }
    if (ev.moduleStatus.toLowerCase() === 'success') {
      successCount++;
    }
    const pri = ev.priority.toLowerCase();
    if (pri === 'urgent' || pri === 'high') {
      urgentOrHighCount++;
    }
    if (ev.customerName && ev.customerName !== 'n/a') {
      customers.add(ev.customerName);
    }
    if (ev.department) {
      departments.add(ev.department);
    }
  }

  return {
    totalEvents,
    totalRevenueValue,
    avgConfidencePct: (confidenceSum / totalEvents) * 100,
    autonomousRatePct: (autonomousCount / totalEvents) * 100,
    pendingApprovalCount,
    pendingApprovalValue,
    successRatePct: (successCount / totalEvents) * 100,
    uniqueCustomers: customers.size,
    uniqueDepartments: departments.size,
    urgentOrHighCount,
  };
}
