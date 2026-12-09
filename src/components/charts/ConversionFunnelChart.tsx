import { useMemo, useState } from 'react';
import { AutomationEvent } from '../../types/analytics';

interface ConversionFunnelChartProps {
  events: AutomationEvent[];
}

export function ConversionFunnelChart({ events }: ConversionFunnelChartProps) {
  const [hoveredStage, setHoveredStage] = useState<string | null>(null);

  const stages = useMemo(() => {
    const total = events.length;
    const highConfidence = events.filter((e) => e.confidence >= 0.85);
    const moduleExecuted = events.filter((e) => Boolean(e.module && e.moduleAction));
    const clearedApproval = events.filter((e) => {
      const s = e.approvalStatus.toLowerCase();
      return s.includes('approved') || !e.approvalRequired;
    });
    const completedSuccess = events.filter(
      (e) => e.moduleStatus.toLowerCase() === 'success'
    );

    const list = [
      {
        id: 'ingested',
        label: 'Events Ingested',
        sublabel: 'Multi-channel webhook & inbox intake',
        items: events,
        gradient: 'from-cyan-400 to-sky-500',
      },
      {
        id: 'classified',
        label: 'High-Confidence Parsed',
        sublabel: 'AI confidence ≥ 85%',
        items: highConfidence,
        gradient: 'from-sky-400 to-indigo-400',
      },
      {
        id: 'routed',
        label: 'Module Dispatched',
        sublabel: 'CRM, ERP, HRIS, Support & Inventory',
        items: moduleExecuted,
        gradient: 'from-indigo-400 to-violet-500',
      },
      {
        id: 'approved',
        label: 'Policy Cleared',
        sublabel: 'Auto-approved or signed off',
        items: clearedApproval,
        gradient: 'from-violet-400 to-fuchsia-500',
      },
      {
        id: 'verified',
        label: 'Verified Success',
        sublabel: 'Final module execution confirmed',
        items: completedSuccess,
        gradient: 'from-emerald-400 to-cyan-400',
      },
    ];

    return list.map((stage) => {
      const count = stage.items.length;
      const pct = total > 0 ? (count / total) * 100 : 0;
      const value = stage.items.reduce((acc, ev) => acc + ev.amountValue, 0);
      return { ...stage, count, pct, value };
    });
  }, [events]);

  if (events.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No funnel telemetry available.
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {stages.map((stage, idx) => {
        const isHovered = hoveredStage === stage.id;
        const prevCount = idx > 0 ? stages[idx - 1].count : stage.count;
        const stepRetention =
          prevCount > 0 ? ((stage.count / prevCount) * 100).toFixed(0) : '0';

        return (
          <div
            key={stage.id}
            onMouseEnter={() => setHoveredStage(stage.id)}
            onMouseLeave={() => setHoveredStage(null)}
            className={`rounded-lg border px-3 py-2.5 transition-colors ${
              isHovered
                ? 'border-cyan-400/40 bg-slate-900/80'
                : 'border-slate-800/80 bg-slate-950/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono-tabular text-slate-500">0{idx + 1}.</span>
                  <span className="truncate font-medium text-slate-100">
                    {stage.label}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-slate-400">
                  {stage.sublabel}
                </p>
              </div>

              <div className="shrink-0 text-right font-mono-tabular">
                <div className="text-sm font-semibold text-white">
                  {stage.count}{' '}
                  <span className="text-xs font-normal text-cyan-300">
                    ({stage.pct.toFixed(0)}%)
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  {stage.value.toLocaleString('en-US', {
                    style: 'currency',
                    currency: 'USD',
                    maximumFractionDigits: 0,
                  })}
                  {idx > 0 && ` · ${stepRetention}% step`}
                </div>
              </div>
            </div>

            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-900">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${stage.gradient} transition-all duration-500`}
                style={{ width: `${Math.max(4, stage.pct)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
