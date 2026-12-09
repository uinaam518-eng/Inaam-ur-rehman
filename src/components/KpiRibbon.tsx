import { motion } from 'motion/react';
import {
  Activity,
  Bot,
  CheckCircle2,
  DollarSign,
  ShieldAlert,
} from 'lucide-react';
import { ComputedKPIs } from '../types/analytics';

interface KpiRibbonProps {
  kpis: ComputedKPIs;
  lastSyncedAt: string;
  isSyncing: boolean;
}

export function KpiRibbon({ kpis, lastSyncedAt, isSyncing }: KpiRibbonProps) {
  const cards = [
    {
      label: 'Processed Pipeline Value',
      value: kpis.totalRevenueValue.toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2,
      }),
      detail: `${kpis.pendingApprovalValue.toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      })} gated in approvals`,
      icon: DollarSign,
      accent: 'text-cyan-300',
      borderAccent: 'hover:border-cyan-400/45',
      barColor: 'from-cyan-400 to-sky-500',
      pct: kpis.totalRevenueValue > 0 ? 100 : 0,
    },
    {
      label: 'Automation Events',
      value: String(kpis.totalEvents),
      detail: `${kpis.uniqueDepartments} departments · ${kpis.uniqueCustomers} accounts`,
      icon: Activity,
      accent: 'text-violet-300',
      borderAccent: 'hover:border-violet-400/45',
      barColor: 'from-violet-400 to-fuchsia-500',
      pct: Math.min(100, kpis.totalEvents * 10),
    },
    {
      label: 'Mean AI Confidence',
      value: `${kpis.avgConfidencePct.toFixed(1)}%`,
      detail: `${kpis.urgentOrHighCount} high/urgent priority items`,
      icon: Bot,
      accent: 'text-sky-300',
      borderAccent: 'hover:border-sky-400/45',
      barColor: 'from-sky-400 to-cyan-300',
      pct: kpis.avgConfidencePct,
    },
    {
      label: 'Autonomous Execution',
      value: `${kpis.autonomousRatePct.toFixed(1)}%`,
      detail: `${kpis.successRatePct.toFixed(0)}% module completion rate`,
      icon: CheckCircle2,
      accent: 'text-emerald-300',
      borderAccent: 'hover:border-emerald-400/45',
      barColor: 'from-emerald-400 to-teal-400',
      pct: kpis.autonomousRatePct,
    },
    {
      label: 'Approval Gate Queue',
      value: String(kpis.pendingApprovalCount),
      detail:
        kpis.pendingApprovalCount > 0
          ? 'Human sign-off required'
          : 'All workflows cleared',
      icon: ShieldAlert,
      accent: kpis.pendingApprovalCount > 0 ? 'text-amber-300' : 'text-emerald-300',
      borderAccent:
        kpis.pendingApprovalCount > 0
          ? 'hover:border-amber-400/45'
          : 'hover:border-emerald-400/45',
      barColor:
        kpis.pendingApprovalCount > 0
          ? 'from-amber-400 to-orange-500'
          : 'from-emerald-400 to-cyan-400',
      pct:
        kpis.totalEvents > 0
          ? (kpis.pendingApprovalCount / kpis.totalEvents) * 100
          : 0,
    },
  ];

  return (
    <section aria-label="Key Performance Indicators" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>Executive Telemetry Overview</span>
        <span className="font-mono-tabular">
          {isSyncing
            ? 'Refreshing live stream...'
            : `Last synced ${new Date(lastSyncedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}`}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
              className={`glass-panel glass-panel-interactive ${card.borderAccent} group relative overflow-hidden rounded-xl p-4 hover:-translate-y-0.5`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-slate-400">{card.label}</span>
                <Icon className={`h-4 w-4 shrink-0 ${card.accent} opacity-85 transition-opacity group-hover:opacity-100`} />
              </div>

              <div className="mt-2.5 font-mono-tabular text-2xl font-semibold tracking-tight text-white">
                {card.value}
              </div>

              <p className="mt-1.5 truncate text-xs text-slate-400">{card.detail}</p>

              <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${card.barColor} transition-all duration-500`}
                  style={{ width: `${Math.max(4, Math.min(100, card.pct))}%` }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
