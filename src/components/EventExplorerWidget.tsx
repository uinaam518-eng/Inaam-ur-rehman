import { useMemo, useState } from 'react';
import { Download, Search, Table2 } from 'lucide-react';
import { AutomationEvent } from '../types/analytics';

interface EventExplorerWidgetProps {
  events: AutomationEvent[];
  activeDepartment: string;
  onChangeDepartment: (dept: string) => void;
  onInspectEvent: (event: AutomationEvent) => void;
}

export function EventExplorerWidget({
  events,
  activeDepartment,
  onChangeDepartment,
  onInspectEvent,
}: EventExplorerWidgetProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [showAll22Columns, setShowAll22Columns] = useState(false);

  const departments = useMemo(() => {
    const set = new Set(events.map((e) => e.department).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [events]);

  const priorities = useMemo(() => {
    const set = new Set(events.map((e) => e.priority).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [events]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (activeDepartment !== 'ALL' && ev.department !== activeDepartment) {
        return false;
      }
      if (priorityFilter !== 'ALL' && ev.priority !== priorityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        ev.eventId.toLowerCase().includes(q) ||
        ev.customerName.toLowerCase().includes(q) ||
        ev.email.toLowerCase().includes(q) ||
        ev.department.toLowerCase().includes(q) ||
        ev.source.toLowerCase().includes(q) ||
        ev.action.toLowerCase().includes(q) ||
        ev.summary.toLowerCase().includes(q) ||
        ev.module.toLowerCase().includes(q) ||
        ev.rawInput.toLowerCase().includes(q)
      );
    });
  }, [events, activeDepartment, priorityFilter, searchQuery]);

  const handleExportCsv = () => {
    const headers = [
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
    ];
    const escape = (val: unknown) => {
      const s = String(val ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csvRows = [
      headers.join(','),
      ...filtered.map((ev) =>
        [
          ev.eventId,
          ev.receivedAt,
          ev.source,
          ev.department,
          ev.action,
          ev.priority,
          ev.confidence,
          ev.summary,
          ev.approvalRequired ? 'TRUE' : 'FALSE',
          ev.approvalReason,
          ev.suggestedNextStep,
          ev.recordType,
          ev.customerName,
          ev.email,
          ev.amount,
          ev.rawInput,
          ev.module,
          ev.moduleAction,
          ev.moduleStatus,
          ev.approvalStatus,
          ev.executionMode,
          ev.loggedAt,
        ]
          .map(escape)
          .join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `automation_events_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Filter & Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, customer, summary, module..."
              className="w-64 rounded-lg border border-slate-800 bg-slate-950/80 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by department"
            value={activeDepartment}
            onChange={(e) => onChangeDepartment(e.target.value)}
            className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-400/50 focus:outline-none"
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                {d === 'ALL' ? 'All Departments' : d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-400/50 focus:outline-none"
          >
            {priorities.map((p) => (
              <option key={p} value={p}>
                {p === 'ALL' ? 'All Priorities' : p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAll22Columns((v) => !v)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              showAll22Columns
                ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800 bg-slate-950/80 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            {showAll22Columns ? 'Compact View' : 'All 22 Schema Columns'}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800/90 bg-slate-950/60">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/60 text-[11px] font-medium text-slate-400">
              <th className="whitespace-nowrap px-3.5 py-2.5">eventId</th>
              <th className="whitespace-nowrap px-3.5 py-2.5">receivedAt</th>
              {showAll22Columns && (
                <th className="whitespace-nowrap px-3.5 py-2.5">source</th>
              )}
              <th className="whitespace-nowrap px-3.5 py-2.5">department</th>
              <th className="whitespace-nowrap px-3.5 py-2.5">action</th>
              <th className="whitespace-nowrap px-3.5 py-2.5">priority</th>
              <th className="whitespace-nowrap px-3.5 py-2.5 text-right">
                confidence
              </th>
              {showAll22Columns && (
                <>
                  <th className="whitespace-nowrap px-3.5 py-2.5">summary</th>
                  <th className="whitespace-nowrap px-3.5 py-2.5">
                    approvalRequired
                  </th>
                  <th className="whitespace-nowrap px-3.5 py-2.5">
                    approvalReason
                  </th>
                  <th className="whitespace-nowrap px-3.5 py-2.5">
                    suggestedNextStep
                  </th>
                  <th className="whitespace-nowrap px-3.5 py-2.5">recordType</th>
                </>
              )}
              <th className="whitespace-nowrap px-3.5 py-2.5">customerName</th>
              {showAll22Columns && (
                <th className="whitespace-nowrap px-3.5 py-2.5">email</th>
              )}
              <th className="whitespace-nowrap px-3.5 py-2.5 text-right">amount</th>
              {showAll22Columns && (
                <th className="whitespace-nowrap px-3.5 py-2.5">rawInput</th>
              )}
              <th className="whitespace-nowrap px-3.5 py-2.5">module</th>
              {showAll22Columns && (
                <th className="whitespace-nowrap px-3.5 py-2.5">moduleAction</th>
              )}
              <th className="whitespace-nowrap px-3.5 py-2.5">moduleStatus</th>
              <th className="whitespace-nowrap px-3.5 py-2.5">approvalStatus</th>
              <th className="whitespace-nowrap px-3.5 py-2.5">executionMode</th>
              {showAll22Columns && (
                <th className="whitespace-nowrap px-3.5 py-2.5">loggedAt</th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800/70">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={showAll22Columns ? 22 : 11}
                  className="px-4 py-10 text-center text-slate-400"
                >
                  No events match your current filters.
                </td>
              </tr>
            ) : (
              filtered.map((ev) => {
                const priColor =
                  ev.priority.toLowerCase() === 'urgent'
                    ? 'text-rose-400'
                    : ev.priority.toLowerCase() === 'high'
                      ? 'text-amber-300'
                      : 'text-slate-300';
                const statusColor =
                  ev.moduleStatus.toLowerCase() === 'success'
                    ? 'text-emerald-300'
                    : 'text-amber-300';
                const approvalColor =
                  ev.approvalStatus.toLowerCase().includes('approved')
                    ? 'text-cyan-300'
                    : 'text-amber-300';

                return (
                  <tr
                    key={ev.eventId}
                    onClick={() => onInspectEvent(ev)}
                    className={`cursor-pointer transition-colors hover:bg-cyan-500/10 ${
                      ev.fromWebhook ? 'bg-violet-500/5' : ''
                    }`}
                  >
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono-tabular text-cyan-300">
                      {ev.eventId}
                      {ev.fromWebhook && (
                        <span className="ml-1.5 text-[10px] text-violet-300">
                          · Live
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono-tabular text-slate-400">
                      {ev.receivedAt}
                    </td>
                    {showAll22Columns && (
                      <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-300">
                        {ev.source}
                      </td>
                    )}
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-medium text-slate-100">
                      {ev.department}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono-tabular text-slate-300">
                      {ev.action}
                    </td>
                    <td className={`whitespace-nowrap px-3.5 py-2.5 font-medium ${priColor}`}>
                      {ev.priority}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono-tabular text-slate-200">
                      {(ev.confidence * 100).toFixed(0)}%
                    </td>
                    {showAll22Columns && (
                      <>
                        <td className="max-w-xs truncate px-3.5 py-2.5 text-slate-300">
                          {ev.summary}
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-2.5 font-mono-tabular text-slate-300">
                          {ev.approvalRequired ? 'TRUE' : 'FALSE'}
                        </td>
                        <td className="max-w-xs truncate px-3.5 py-2.5 text-slate-300">
                          {ev.approvalReason}
                        </td>
                        <td className="max-w-xs truncate px-3.5 py-2.5 text-slate-300">
                          {ev.suggestedNextStep}
                        </td>
                        <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-300">
                          {ev.recordType}
                        </td>
                      </>
                    )}
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-100">
                      {ev.customerName}
                    </td>
                    {showAll22Columns && (
                      <td className="whitespace-nowrap px-3.5 py-2.5 font-mono-tabular text-slate-400">
                        {ev.email}
                      </td>
                    )}
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono-tabular font-semibold text-white">
                      {ev.amount}
                    </td>
                    {showAll22Columns && (
                      <td className="max-w-xs truncate px-3.5 py-2.5 text-slate-400">
                        {ev.rawInput}
                      </td>
                    )}
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-200">
                      {ev.module}
                    </td>
                    {showAll22Columns && (
                      <td className="whitespace-nowrap px-3.5 py-2.5 font-mono-tabular text-slate-300">
                        {ev.moduleAction}
                      </td>
                    )}
                    <td className={`whitespace-nowrap px-3.5 py-2.5 font-medium ${statusColor}`}>
                      {ev.moduleStatus}
                    </td>
                    <td className={`whitespace-nowrap px-3.5 py-2.5 font-medium ${approvalColor}`}>
                      {ev.approvalStatus}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-300">
                      {ev.executionMode}
                    </td>
                    {showAll22Columns && (
                      <td className="whitespace-nowrap px-3.5 py-2.5 font-mono-tabular text-slate-400">
                        {ev.loggedAt}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>
          Showing <strong className="font-mono-tabular text-slate-200">{filtered.length}</strong> of{' '}
          <strong className="font-mono-tabular text-slate-200">{events.length}</strong> records · Click any row to inspect all 22 metrics
        </span>
        <span className="font-mono-tabular">Schema: 22 verified telemetry fields</span>
      </div>
    </div>
  );
}
