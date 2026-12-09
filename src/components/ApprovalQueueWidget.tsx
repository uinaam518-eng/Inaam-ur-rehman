import { AlertTriangle, ArrowUpRight, MessageSquare } from 'lucide-react';
import { AutomationEvent } from '../types/analytics';

interface ApprovalQueueWidgetProps {
  events: AutomationEvent[];
  onInspectEvent: (event: AutomationEvent) => void;
  onAskCopilot: (prompt: string) => void;
}

export function ApprovalQueueWidget({
  events,
  onInspectEvent,
  onAskCopilot,
}: ApprovalQueueWidgetProps) {
  const pendingItems = events.filter(
    (ev) =>
      ev.approvalRequired ||
      ev.approvalStatus.toLowerCase().includes('pending')
  );

  if (pendingItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/5 py-10 text-center">
        <p className="text-sm font-medium text-emerald-300">
          All automation workflows are cleared
        </p>
        <p className="mt-1 text-xs text-slate-400">
          No pending human-in-the-loop approvals remain in the current sync window.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
      {pendingItems.map((ev) => {
        const isUrgent = ev.priority.toLowerCase() === 'urgent';
        return (
          <div
            key={ev.eventId}
            className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-slate-950/65 p-4 transition-colors hover:border-amber-400/40"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono-tabular text-cyan-300">{ev.eventId}</span>
                <span
                  className={`flex items-center gap-1 font-medium ${
                    isUrgent ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {ev.priority} · {ev.approvalStatus}
                </span>
              </div>

              <div className="mt-2 flex items-baseline justify-between gap-2">
                <h3 className="truncate text-sm font-semibold text-white">
                  {ev.customerName}
                </h3>
                <span className="shrink-0 font-mono-tabular text-sm font-semibold text-amber-200">
                  {ev.amount}
                </span>
              </div>

              <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                <span>{ev.department}</span>
                <span>·</span>
                <span>{ev.module}</span>
                <span>·</span>
                <span className="font-mono-tabular">
                  {(ev.confidence * 100).toFixed(0)}% conf
                </span>
              </div>

              <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-300">
                {ev.approvalReason}
              </p>

              <p className="mt-2 line-clamp-2 text-xs text-cyan-200/85">
                Next: {ev.suggestedNextStep}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
              <button
                type="button"
                onClick={() =>
                  onAskCopilot(
                    `Review approval event ${ev.eventId} for ${ev.customerName} (${ev.amount}, ${ev.department}). Reason: ${ev.approvalReason}. Recommended action?`
                  )
                }
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-500/20"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Ask Copilot
              </button>

              <button
                type="button"
                onClick={() => onInspectEvent(ev)}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
              >
                Inspect 22 Fields
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
