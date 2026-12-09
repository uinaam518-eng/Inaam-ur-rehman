import { useMemo, useState } from 'react';
import { AutomationEvent } from '../../types/analytics';

interface EngagementMetricsChartProps {
  events: AutomationEvent[];
}

export function EngagementMetricsChart({ events }: EngagementMetricsChartProps) {
  const [hoveredMode, setHoveredMode] = useState<string | null>(null);

  const sourceStats = useMemo(() => {
    const map = new Map<string, { source: string; count: number; avgConf: number }>();
    for (const ev of events) {
      const current = map.get(ev.source) ?? {
        source: ev.source,
        count: 0,
        avgConf: 0,
      };
      current.avgConf =
        (current.avgConf * current.count + ev.confidence) / (current.count + 1);
      current.count += 1;
      map.set(ev.source, current);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [events]);

  const modeStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ev of events) {
      const mode = ev.executionMode || 'Autonomous';
      counts.set(mode, (counts.get(mode) ?? 0) + 1);
    }
    const palette: Record<string, string> = {
      Autonomous: '#22d3ee',
      'Semi-Autonomous': '#a855f7',
      'Human-in-the-Loop': '#f59e0b',
    };
    const total = Math.max(1, events.length);
    return Array.from(counts.entries()).map(([mode, count]) => ({
      mode,
      count,
      pct: (count / total) * 100,
      color: palette[mode] || '#38bdf8',
    }));
  }, [events]);

  if (events.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No engagement telemetry available.
      </div>
    );
  }

  // Build SVG Donut arcs
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
      {/* Execution Mode Donut */}
      <div className="flex flex-col items-center justify-center md:col-span-5">
        <div className="relative h-36 w-36">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="rgba(30, 41, 59, 0.8)"
              strokeWidth="12"
            />
            {modeStats.map((seg) => {
              const dashLen = (seg.pct / 100) * circumference;
              const dashOffset = -(cumulativePct / 100) * circumference;
              cumulativePct += seg.pct;
              const isHovered = hoveredMode === seg.mode;

              return (
                <circle
                  key={seg.mode}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHovered ? '15' : '12'}
                  strokeDasharray={`${dashLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="butt"
                  className="cursor-pointer transition-all duration-200"
                  onMouseEnter={() => setHoveredMode(seg.mode)}
                  onMouseLeave={() => setHoveredMode(null)}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono-tabular text-lg font-semibold text-white">
              {hoveredMode
                ? `${
                    modeStats.find((m) => m.mode === hoveredMode)?.pct.toFixed(0) ?? 0
                  }%`
                : events.length}
            </span>
            <span className="max-w-[76px] truncate text-[10px] text-slate-400">
              {hoveredMode || 'Total Events'}
            </span>
          </div>
        </div>

        <div className="mt-3 w-full space-y-1.5">
          {modeStats.map((seg) => (
            <div
              key={seg.mode}
              onMouseEnter={() => setHoveredMode(seg.mode)}
              onMouseLeave={() => setHoveredMode(null)}
              className="flex cursor-pointer items-center justify-between rounded px-2 py-1 text-xs hover:bg-slate-800/50"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-slate-300">{seg.mode}</span>
              </div>
              <span className="font-mono-tabular text-slate-200">
                {seg.count} ({seg.pct.toFixed(0)}%)
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Intake Source & Confidence Calibration */}
      <div className="flex flex-col justify-between space-y-3 md:col-span-7">
        <div className="text-xs font-medium text-slate-300">
          Intake Channels & AI Confidence
        </div>
        <div className="space-y-3">
          {sourceStats.map((src) => (
            <div key={src.source} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="truncate text-slate-200">{src.source}</span>
                <span className="shrink-0 font-mono-tabular text-slate-400">
                  {src.count} · {(src.avgConf * 100).toFixed(0)}% conf
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500"
                  style={{ width: `${Math.round(src.avgConf * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
