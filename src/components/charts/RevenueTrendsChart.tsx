import { useMemo, useState } from 'react';
import { AutomationEvent } from '../../types/analytics';

interface RevenueTrendsChartProps {
  events: AutomationEvent[];
  onSelectEvent?: (event: AutomationEvent) => void;
}

export function RevenueTrendsChart({
  events,
  onSelectEvent,
}: RevenueTrendsChartProps) {
  const [viewMode, setViewMode] = useState<'timeline' | 'department'>('timeline');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => a.receivedAt.localeCompare(b.receivedAt));
  }, [events]);

  const deptTotals = useMemo(() => {
    const map = new Map<string, { department: string; value: number; count: number }>();
    for (const ev of events) {
      const existing = map.get(ev.department) ?? {
        department: ev.department,
        value: 0,
        count: 0,
      };
      existing.value += ev.amountValue;
      existing.count += 1;
      map.set(ev.department, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [events]);

  if (events.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No financial event data available.
      </div>
    );
  }

  // SVG Timeline geometry
  const width = 560;
  const height = 220;
  const padL = 56;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxAmount = Math.max(100, ...sortedEvents.map((e) => e.amountValue));
  const points = sortedEvents.map((ev, idx) => {
    const x =
      sortedEvents.length === 1
        ? padL + plotW / 2
        : padL + (idx / (sortedEvents.length - 1)) * plotW;
    const y = padT + plotH - (ev.amountValue / maxAmount) * plotH;
    return { x, y, ev };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(
          1
        )} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const hoveredPoint =
    hoveredIdx !== null && points[hoveredIdx] ? points[hoveredIdx] : null;

  const maxDeptVal = Math.max(100, ...deptTotals.map((d) => d.value));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4 text-xs text-slate-400">
          <span>
            Peak Ticket:{' '}
            <strong className="font-mono-tabular text-cyan-300">
              {maxAmount.toLocaleString('en-US', {
                style: 'currency',
                currency: 'USD',
                maximumFractionDigits: 0,
              })}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Active Segments:{' '}
            <strong className="font-mono-tabular text-slate-200">
              {deptTotals.length}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/70 p-1">
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              viewMode === 'timeline'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Timeline Curve
          </button>
          <button
            type="button"
            onClick={() => setViewMode('department')}
            className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              viewMode === 'department'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            By Department
          </button>
        </div>
      </div>

      {viewMode === 'timeline' ? (
        <div className="relative">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-56 w-full overflow-visible"
            role="img"
            aria-label="Revenue and Transaction Value Timeline"
          >
            <defs>
              <linearGradient id="cyberAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.38" />
                <stop offset="65%" stopColor="#a855f7" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#060913" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="cyberLineGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="50%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#c084fc" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((step) => {
              const y = padT + plotH - step * plotH;
              const labelVal = Math.round(maxAmount * step);
              return (
                <g key={step}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={width - padR}
                    y2={y}
                    stroke="rgba(148, 163, 184, 0.12)"
                    strokeDasharray="3 4"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 text-[10px] font-mono"
                  >
                    ${labelVal >= 1000 ? `${(labelVal / 1000).toFixed(1)}k` : labelVal}
                  </text>
                </g>
              );
            })}

            {areaPath && <path d={areaPath} fill="url(#cyberAreaGrad)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="url(#cyberLineGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Interactive vertical guide + data nodes */}
            {hoveredPoint && (
              <line
                x1={hoveredPoint.x}
                y1={padT}
                x2={hoveredPoint.x}
                y2={padT + plotH}
                stroke="rgba(34, 211, 238, 0.45)"
                strokeDasharray="3 3"
              />
            )}

            {points.map((pt, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <g
                  key={pt.ev.eventId}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => onSelectEvent?.(pt.ev)}
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 12 : 8}
                    fill="rgba(34, 211, 238, 0.16)"
                    className="transition-all duration-150"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 5 : 3.5}
                    fill={pt.ev.approvalRequired ? '#f59e0b' : '#22d3ee'}
                    stroke="#050814"
                    strokeWidth="1.5"
                  />
                  <text
                    x={pt.x}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px] font-mono"
                  >
                    {pt.ev.receivedAt.slice(11, 16) || pt.ev.eventId.slice(-3)}
                  </text>
                </g>
              );
            })}
          </svg>

          {hoveredPoint && (
            <div className="pointer-events-none absolute right-3 top-2 rounded-lg border border-cyan-400/35 bg-slate-950/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
              <div className="font-mono-tabular font-semibold text-cyan-300">
                {hoveredPoint.ev.amount} · {hoveredPoint.ev.department}
              </div>
              <div className="mt-0.5 text-slate-200">{hoveredPoint.ev.customerName}</div>
              <div className="mt-0.5 font-mono-tabular text-[11px] text-slate-400">
                {hoveredPoint.ev.eventId} · {hoveredPoint.ev.approvalStatus}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3 py-2">
          {deptTotals.map((item) => {
            const pct = Math.max(4, (item.value / maxDeptVal) * 100);
            return (
              <div key={item.department} className="group space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-200">{item.department}</span>
                    <span className="text-slate-500">·</span>
                    <span className="font-mono-tabular text-slate-400">
                      {item.count} {item.count === 1 ? 'event' : 'events'}
                    </span>
                  </div>
                  <span className="font-mono-tabular font-semibold text-cyan-300">
                    {item.value.toLocaleString('en-US', {
                      style: 'currency',
                      currency: 'USD',
                    })}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/90">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500 transition-all duration-500 group-hover:brightness-125"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
