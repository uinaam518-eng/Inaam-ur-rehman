import { useMemo } from 'react';
import { AutomationEvent } from '../../types/analytics';

interface DepartmentPerformanceChartProps {
  events: AutomationEvent[];
  activeDepartment: string;
  onSelectDepartment: (dept: string) => void;
}

export function DepartmentPerformanceChart({
  events,
  activeDepartment,
  onSelectDepartment,
}: DepartmentPerformanceChartProps) {
  const rows = useMemo(() => {
    const map = new Map<
      string,
      {
        department: string;
        module: string;
        count: number;
        successCount: number;
        avgConf: number;
        totalValue: number;
        topPriority: string;
        latestStatus: string;
      }
    >();

    const rankPriority = (p: string) => {
      const low = p.toLowerCase();
      if (low === 'urgent') return 4;
      if (low === 'high') return 3;
      if (low === 'medium') return 2;
      return 1;
    };

    for (const ev of events) {
      const existing = map.get(ev.department);
      const isSuccess = ev.moduleStatus.toLowerCase() === 'success';
      if (!existing) {
        map.set(ev.department, {
          department: ev.department,
          module: ev.module,
          count: 1,
          successCount: isSuccess ? 1 : 0,
          avgConf: ev.confidence,
          totalValue: ev.amountValue,
          topPriority: ev.priority,
          latestStatus: ev.moduleStatus,
        });
      } else {
        existing.avgConf =
          (existing.avgConf * existing.count + ev.confidence) / (existing.count + 1);
        existing.count += 1;
        if (isSuccess) existing.successCount += 1;
        existing.totalValue += ev.amountValue;
        if (rankPriority(ev.priority) > rankPriority(existing.topPriority)) {
          existing.topPriority = ev.priority;
        }
      }
    }

    return Array.from(map.values()).sort((a, b) => b.totalValue - a.totalValue);
  }, [events]);

  if (rows.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No department performance data available.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Click any department row to filter the event ledger</span>
        {activeDepartment !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectDepartment('ALL')}
            className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
          >
            Clear Filter ({activeDepartment})
          </button>
        )}
      </div>

      <div className="divide-y divide-slate-800/80 overflow-hidden rounded-lg border border-slate-800/80 bg-slate-950/50">
        {rows.map((row) => {
          const isSelected = activeDepartment === row.department;
          const successRate = (row.successCount / row.count) * 100;
          const statusColor =
            row.latestStatus.toLowerCase() === 'success'
              ? 'text-emerald-300'
              : 'text-amber-300';

          return (
            <button
              key={row.department}
              type="button"
              onClick={() =>
                onSelectDepartment(isSelected ? 'ALL' : row.department)
              }
              className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                isSelected
                  ? 'bg-cyan-500/15'
                  : 'hover:bg-slate-900/70'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium text-white">
                    {row.department}
                  </span>
                  <span className="text-slate-500">/</span>
                  <span className="font-mono-tabular text-xs text-cyan-300">
                    {row.module}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                  <span>Priority: {row.topPriority}</span>
                  <span>·</span>
                  <span className={statusColor}>{row.latestStatus}</span>
                </div>
              </div>

              <div className="shrink-0 text-right font-mono-tabular">
                <div className="text-sm font-semibold text-slate-100">
                  {row.totalValue.toLocaleString('en-US', {
                    style: 'currency',
                    currency: 'USD',
                    maximumFractionDigits: 0,
                  })}
                </div>
                <div className="text-[11px] text-slate-400">
                  {(row.avgConf * 100).toFixed(0)}% conf · {successRate.toFixed(0)}% ok
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
