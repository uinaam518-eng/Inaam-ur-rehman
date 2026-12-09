import { MessageSquare, X } from 'lucide-react';
import { AutomationEvent } from '../types/analytics';

interface EventDetailModalProps {
  event: AutomationEvent | null;
  onClose: () => void;
  onAskCopilot: (prompt: string) => void;
}

export function EventDetailModal({
  event,
  onClose,
  onAskCopilot,
}: EventDetailModalProps) {
  if (!event) return null;

  const fields: Array<{ key: string; value: string }> = [
    { key: 'eventId', value: event.eventId },
    { key: 'receivedAt', value: event.receivedAt },
    { key: 'source', value: event.source },
    { key: 'department', value: event.department },
    { key: 'action', value: event.action },
    { key: 'priority', value: event.priority },
    { key: 'confidence', value: `${(event.confidence * 100).toFixed(1)}% (${event.confidence})` },
    { key: 'recordType', value: event.recordType },
    { key: 'customerName', value: event.customerName },
    { key: 'email', value: event.email },
    { key: 'amount', value: event.amount },
    { key: 'module', value: event.module },
    { key: 'moduleAction', value: event.moduleAction },
    { key: 'moduleStatus', value: event.moduleStatus },
    { key: 'approvalRequired', value: event.approvalRequired ? 'TRUE' : 'FALSE' },
    { key: 'approvalStatus', value: event.approvalStatus },
    { key: 'executionMode', value: event.executionMode },
    { key: 'loggedAt', value: event.loggedAt },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Event details for ${event.eventId}`}
      onClick={onClose}
    >
      <div
        className="glass-panel max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-cyan-400/30 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="font-mono-tabular text-xs text-cyan-300">
              {event.eventId} · {event.recordType}
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">
              {event.customerName} — {event.amount}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {event.department} · {event.source} · {event.executionMode}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:border-slate-600 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-4">
            <div className="text-xs font-medium text-slate-400">summary</div>
            <p className="mt-1 text-sm leading-relaxed text-slate-100">
              {event.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-4">
              <div className="text-xs font-medium text-slate-400">approvalReason</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {event.approvalReason}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-4">
              <div className="text-xs font-medium text-slate-400">
                suggestedNextStep
              </div>
              <p className="mt-1 text-xs leading-relaxed text-cyan-200">
                {event.suggestedNextStep}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-4">
            <div className="text-xs font-medium text-slate-400">rawInput</div>
            <p className="mt-1 font-mono-tabular text-xs leading-relaxed text-slate-300">
              {event.rawInput}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {fields.map((f) => (
              <div
                key={f.key}
                className="rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2"
              >
                <div className="font-mono-tabular text-[11px] text-slate-400">
                  {f.key}
                </div>
                <div className="mt-0.5 truncate font-mono-tabular text-xs font-medium text-slate-100">
                  {f.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={() => {
              onAskCopilot(
                `Analyze event ${event.eventId} (${event.department} / ${event.action}, amount ${event.amount}, status ${event.approvalStatus}). Summary: ${event.summary}`
              );
              onClose();
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Send to Webhook Chatbot
          </button>
        </div>
      </div>
    </div>
  );
}
