import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Database,
  LayoutGrid,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AutomationEvent,
  ChatMessage,
  SheetConnectionConfig,
  WidgetConfig,
  WidgetId,
} from './types/analytics';
import {
  DEFAULT_WIDGETS,
  computeKPIs,
  extractEventsFromWebhookPayload,
  getSampleEvents,
} from './data/sampleEvents';
import {
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/googleAuth';
import {
  SheetTabInfo,
  fetchGoogleSheetPublic,
  fetchGoogleSheetWithOAuth,
} from './lib/googleSheets';
import { KpiRibbon } from './components/KpiRibbon';
import { WidgetWrapper } from './components/WidgetWrapper';
import { RevenueTrendsChart } from './components/charts/RevenueTrendsChart';
import { ConversionFunnelChart } from './components/charts/ConversionFunnelChart';
import { EngagementMetricsChart } from './components/charts/EngagementMetricsChart';
import { DepartmentPerformanceChart } from './components/charts/DepartmentPerformanceChart';
import { ApprovalQueueWidget } from './components/ApprovalQueueWidget';
import { EventExplorerWidget } from './components/EventExplorerWidget';
import { EventDetailModal } from './components/EventDetailModal';
import { ChatbotPanel } from './components/ChatbotPanel';
import { GoogleSheetsModal } from './components/GoogleSheetsModal';

const WIDGETS_STORAGE_KEY = 'pulsegrid_widget_layout_v1';
const SHEET_CONFIG_STORAGE_KEY = 'pulsegrid_sheet_config_v1';

const DEFAULT_SHEET_CONFIG: SheetConnectionConfig = {
  spreadsheetInput: '',
  spreadsheetId: '',
  gid: '',
  sheetTitle: '',
  autoRefreshIntervalSec: 60,
  mode: 'sample',
};

function loadSavedWidgets(): WidgetConfig[] {
  try {
    const raw = localStorage.getItem(WIDGETS_STORAGE_KEY);
    if (!raw) return DEFAULT_WIDGETS;
    const parsed = JSON.parse(raw) as WidgetConfig[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_WIDGETS;
    // Ensure all known widgets exist
    const existingIds = new Set(parsed.map((w) => w.id));
    const merged = [...parsed];
    for (const def of DEFAULT_WIDGETS) {
      if (!existingIds.has(def.id)) merged.push(def);
    }
    return merged;
  } catch {
    return DEFAULT_WIDGETS;
  }
}

function loadSavedSheetConfig(): SheetConnectionConfig {
  try {
    const raw = localStorage.getItem(SHEET_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_SHEET_CONFIG;
    return { ...DEFAULT_SHEET_CONFIG, ...(JSON.parse(raw) as Partial<SheetConnectionConfig>) };
  } catch {
    return DEFAULT_SHEET_CONFIG;
  }
}

export default function App() {
  const [events, setEvents] = useState<AutomationEvent[]>(() => getSampleEvents());
  const [widgets, setWidgets] = useState<WidgetConfig[]>(loadSavedWidgets);
  const [sheetConfig, setSheetConfig] = useState<SheetConnectionConfig>(
    loadSavedSheetConfig
  );
  const [discoveredTabs, setDiscoveredTabs] = useState<SheetTabInfo[]>([]);
  const [spreadsheetName, setSpreadsheetName] = useState<string>(
    'AI Business Automation Suite (Baseline)'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(() =>
    new Date().toISOString()
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [needsPrivateAuthPrompt, setNeedsPrivateAuthPrompt] = useState(false);

  // Firebase Auth state (access token kept in memory only via googleAuth.ts)
  const [user, setUser] = useState<User | null>(null);
  const [hasAccessToken, setHasAccessToken] = useState(false);

  // UI state
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [activeDepartment, setActiveDepartment] = useState('ALL');
  const [selectedEvent, setSelectedEvent] = useState<AutomationEvent | null>(null);
  const [isSheetsModalOpen, setIsSheetsModalOpen] = useState(false);
  const [isChatbotOpen, setIsChatbotOpen] = useState(true);
  const [autoRefreshAfterWebhook, setAutoRefreshAfterWebhook] = useState(true);

  // Chatbot state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      text: 'Connected to the AI Business Automation Suite webhook. Ask a question, audit pending approvals, or trigger a workflow update — responses will automatically sync here.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const sessionIdRef = useRef(`session_${Math.random().toString(36).slice(2, 10)}`);

  const kpis = useMemo(() => computeKPIs(events), [events]);

  // Persist widget layout preferences
  useEffect(() => {
    try {
      localStorage.setItem(WIDGETS_STORAGE_KEY, JSON.stringify(widgets));
    } catch {
      // Ignore storage quota errors
    }
  }, [widgets]);

  // Persist sheet connection reference (never tokens)
  useEffect(() => {
    try {
      localStorage.setItem(SHEET_CONFIG_STORAGE_KEY, JSON.stringify(sheetConfig));
    } catch {
      // Ignore storage quota errors
    }
  }, [sheetConfig]);

  const syncFromGoogleSheet = useCallback(
    async (
      cfg: SheetConnectionConfig,
      explicitToken?: string | null
    ): Promise<void> => {
      if (!cfg.spreadsheetId) {
        setLastSyncedAt(new Date().toISOString());
        return;
      }

      setIsSyncing(true);
      setSyncError(null);
      setNeedsPrivateAuthPrompt(false);

      try {
        const token = explicitToken ?? (await getAccessToken());

        if (token) {
          const result = await fetchGoogleSheetWithOAuth(
            cfg.spreadsheetId,
            token,
            cfg.sheetTitle || undefined,
            cfg.gid || undefined
          );
          if (result.events.length > 0) {
            setEvents(result.events);
          }
          setDiscoveredTabs(result.tabs);
          setSpreadsheetName(`${result.spreadsheetTitle} · ${result.sheetTitle}`);
          setLastSyncedAt(result.fetchedAt);
          setSheetConfig((prev) => ({
            ...prev,
            sheetTitle: result.sheetTitle,
            mode: 'oauth',
          }));
          return;
        }

        // Try public link-shared CSV fetch on load when no OAuth token is cached
        const publicResult = await fetchGoogleSheetPublic(
          cfg.spreadsheetId,
          cfg.gid || undefined
        );
        if (publicResult.events.length > 0) {
          setEvents(publicResult.events);
        }
        setSpreadsheetName(`${publicResult.spreadsheetTitle} · ${publicResult.sheetTitle}`);
        setLastSyncedAt(publicResult.fetchedAt);
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Unable to sync Google Sheet.';
        setSyncError(msg);
        if (msg.toLowerCase().includes('private') || msg.toLowerCase().includes('sign-in')) {
          setNeedsPrivateAuthPrompt(true);
        }
      } finally {
        setIsSyncing(false);
      }
    },
    []
  );

  // Initialize Firebase Auth & automatically refresh Google Sheet on app load
  useEffect(() => {
    const unsubscribe = initAuth(
      (authUser, token) => {
        setUser(authUser);
        setHasAccessToken(Boolean(token));
      },
      () => {
        setUser(null);
        setHasAccessToken(false);
      }
    );

    if (sheetConfig.spreadsheetId) {
      void syncFromGoogleSheet(sheetConfig);
    }

    return () => unsubscribe();
    // Run once on initial mount to auto-refresh on every app load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Optional periodic auto-refresh interval
  useEffect(() => {
    if (!sheetConfig.spreadsheetId || sheetConfig.autoRefreshIntervalSec <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      void syncFromGoogleSheet(sheetConfig);
    }, sheetConfig.autoRefreshIntervalSec * 1000);

    return () => window.clearInterval(timer);
  }, [sheetConfig, syncFromGoogleSheet]);

  const handleGoogleSignIn = async () => {
    setSyncError(null);
    const result = await googleSignIn();
    if (result) {
      setUser(result.user);
      setHasAccessToken(true);
      setNeedsPrivateAuthPrompt(false);
      if (sheetConfig.spreadsheetId) {
        await syncFromGoogleSheet(sheetConfig, result.accessToken);
      }
    }
  };

  const handleGoogleLogout = async () => {
    await logout();
    setUser(null);
    setHasAccessToken(false);
  };

  const handleSaveAndSyncSheet = async (newConfig: SheetConnectionConfig) => {
    setSheetConfig(newConfig);
    await syncFromGoogleSheet(newConfig);
    setIsSheetsModalOpen(false);
  };

  const handleResetToSample = () => {
    setSheetConfig(DEFAULT_SHEET_CONFIG);
    setDiscoveredTabs([]);
    setSpreadsheetName('AI Business Automation Suite (Baseline)');
    setEvents(getSampleEvents());
    setSyncError(null);
    setNeedsPrivateAuthPrompt(false);
    setLastSyncedAt(new Date().toISOString());
  };

  // Widget rearrangement handlers
  const handleMoveWidget = (index: number, direction: 'up' | 'down') => {
    const visibleWidgets = widgets.filter((w) => w.visible);
    const target = visibleWidgets[index];
    const swapWith = visibleWidgets[direction === 'up' ? index - 1 : index + 1];
    if (!target || !swapWith) return;

    setWidgets((prev) => {
      const next = [...prev];
      const idxA = next.findIndex((w) => w.id === target.id);
      const idxB = next.findIndex((w) => w.id === swapWith.id);
      if (idxA === -1 || idxB === -1) return prev;
      [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
      return next;
    });
  };

  const handleDragReorder = (fromVisibleIdx: number, toVisibleIdx: number) => {
    const visibleWidgets = widgets.filter((w) => w.visible);
    const fromItem = visibleWidgets[fromVisibleIdx];
    const toItem = visibleWidgets[toVisibleIdx];
    if (!fromItem || !toItem) return;

    setWidgets((prev) => {
      const next = [...prev];
      const realFrom = next.findIndex((w) => w.id === fromItem.id);
      const realTo = next.findIndex((w) => w.id === toItem.id);
      if (realFrom === -1 || realTo === -1) return prev;
      const [removed] = next.splice(realFrom, 1);
      next.splice(realTo, 0, removed);
      return next;
    });
  };

  const handleToggleSpan = (id: WidgetId) => {
    setWidgets((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, span: w.span === 'full' ? 'half' : 'full' } : w
      )
    );
  };

  const handleToggleVisibility = (id: WidgetId) => {
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w))
    );
  };

  const handleResetLayout = () => {
    setWidgets(DEFAULT_WIDGETS);
  };

  // Chatbot webhook integration
  const handleSendChat = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    if (!isChatbotOpen) setIsChatbotOpen(true);

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, userMsg]);
    setIsSendingChat(true);

    try {
      const res = await fetch('/api/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          sessionId: sessionIdRef.current,
          context: {
            kpis,
            totalEvents: events.length,
            spreadsheetId: sheetConfig.spreadsheetId || null,
            activeDepartment,
          },
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        status?: number;
        replyText?: string;
        rawPayload?: unknown;
        error?: string;
      };

      const extractedEvents = extractEventsFromWebhookPayload(data.rawPayload);

      if (extractedEvents.length > 0) {
        setEvents((prev) => {
          const byId = new Map(prev.map((e) => [e.eventId, e]));
          for (const incoming of extractedEvents) {
            byId.set(incoming.eventId, incoming);
          }
          return Array.from(byId.values());
        });
        setLastSyncedAt(new Date().toISOString());
      }

      if (autoRefreshAfterWebhook && sheetConfig.spreadsheetId) {
        void syncFromGoogleSheet(sheetConfig);
      }

      const botMsg: ChatMessage = {
        id: `bot_${Date.now()}`,
        role: 'assistant',
        text:
          data.replyText ||
          data.error ||
          'Webhook processed your request with no text message.',
        timestamp: new Date().toISOString(),
        status: res.ok ? 'ok' : 'error',
        rawPayload: data.rawPayload,
        syncedEventsCount: extractedEvents.length,
      };
      setChatMessages((prev) => [...prev, botMsg]);
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error ? err.message : 'Network error calling webhook.';
      setChatMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: errMsg,
          timestamp: new Date().toISOString(),
          status: 'error',
        },
      ]);
    } finally {
      setIsSendingChat(false);
    }
  };

  const visibleWidgets = widgets.filter((w) => w.visible);
  const hiddenWidgets = widgets.filter((w) => !w.visible);

  const renderWidgetBody = (id: WidgetId) => {
    switch (id) {
      case 'revenue_trends':
        return (
          <RevenueTrendsChart
            events={events}
            onSelectEvent={(ev) => setSelectedEvent(ev)}
          />
        );
      case 'conversion_funnel':
        return <ConversionFunnelChart events={events} />;
      case 'engagement_metrics':
        return <EngagementMetricsChart events={events} />;
      case 'department_performance':
        return (
          <DepartmentPerformanceChart
            events={events}
            activeDepartment={activeDepartment}
            onSelectDepartment={setActiveDepartment}
          />
        );
      case 'approval_queue':
        return (
          <ApprovalQueueWidget
            events={events}
            onInspectEvent={(ev) => setSelectedEvent(ev)}
            onAskCopilot={handleSendChat}
          />
        );
      case 'event_explorer':
        return (
          <EventExplorerWidget
            events={events}
            activeDepartment={activeDepartment}
            onChangeDepartment={setActiveDepartment}
            onInspectEvent={(ev) => setSelectedEvent(ev)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="cyber-backdrop min-h-screen text-slate-100">
      {/* Top Bar Contract: 3 zones (Brand wordmark — 4 nav links — 1 primary CTA) */}
      <header className="sticky top-0 z-30 border-b border-cyan-500/15 bg-[#050814]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1680px] items-center justify-between gap-8 px-6 py-3.5">
          <a
            href="#overview"
            className="font-display whitespace-nowrap shrink-0 bg-gradient-to-r from-cyan-300 via-sky-200 to-violet-300 bg-clip-text text-lg font-bold tracking-tight text-transparent"
          >
            PulseGrid AI
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex"
          >
            <a
              href="#overview"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-cyan-300"
            >
              Overview
            </a>
            <a
              href="#workspace-grid"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-cyan-300"
            >
              Visualizations
            </a>
            <a
              href="#workspace-grid"
              onClick={() => setActiveDepartment('ALL')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-cyan-300"
            >
              Governance
            </a>
            <a
              href="#workspace-grid"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-cyan-300"
            >
              Event Ledger
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsSheetsModalOpen(true)}
              className="neon-glow-cyan inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Database className="h-3.5 w-3.5" />
              {sheetConfig.spreadsheetId ? 'Sheet Connected' : 'Connect Google Sheet'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace: Dashboard Left + Chatbot Docked Right */}
      <div className="mx-auto flex max-w-[1680px] flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-start">
        {/* Left Analytics Control Plane */}
        <main id="overview" className="min-w-0 flex-1 space-y-6">
          {/* Workspace Hero & Toolbar */}
          <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-cyan-300">
                <span>AI Business Automation Suite</span>
                <span className="text-slate-600">/</span>
                <span className="truncate text-slate-300">{spreadsheetName}</span>
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Operations & KPI Command Center
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                Real-time business analytics across 22 schema metrics with rearrangeable widgets and automated webhook sync.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void syncFromGoogleSheet(sheetConfig)}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/40 hover:text-cyan-200 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-cyan-300' : ''}`}
                />
                Refresh Data
              </button>

              <button
                type="button"
                onClick={() => setIsCustomizing((v) => !v)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                  isCustomizing
                    ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                    : 'border-slate-800 bg-slate-900/90 text-slate-200 hover:border-violet-400/40 hover:text-violet-200'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {isCustomizing ? 'Done Customizing' : 'Customize Widgets'}
              </button>

              {isCustomizing && (
                <button
                  type="button"
                  onClick={handleResetLayout}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Layout
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsChatbotOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                  isChatbotOpen
                    ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-slate-900/90 text-slate-200 hover:border-cyan-400/40'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {isChatbotOpen ? 'Hide Chatbot' : 'Open Chatbot'}
              </button>
            </div>
          </div>

          {/* Auth / Private Sheet Banner if user configured a private sheet and hasn't signed in this session */}
          {needsPrivateAuthPrompt && (
            <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-400/35 px-4 py-3">
              <div className="text-xs text-amber-100">
                Your configured Google Sheet requires authentication in this browser session to refresh live data.
              </div>
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-state" />
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    Sign in with Google
                  </span>
                </div>
              </button>
            </div>
          )}

          {/* Restore Hidden Widgets Bar when customizing */}
          {isCustomizing && (
            <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-400/35 px-4 py-3 text-xs">
              <div className="flex items-center gap-2 text-violet-200">
                <LayoutGrid className="h-4 w-4" />
                <span>
                  Drag widgets by their grip handle or use the arrow/width controls to rearrange your command room layout.
                </span>
              </div>
              {hiddenWidgets.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-400">Hidden:</span>
                  {hiddenWidgets.map((hw) => (
                    <button
                      key={hw.id}
                      type="button"
                      onClick={() => handleToggleVisibility(hw.id)}
                      className="rounded-lg border border-violet-400/35 bg-violet-500/15 px-2.5 py-1 text-violet-200 hover:bg-violet-500/25"
                    >
                      + Restore {hw.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* KPI Strip */}
          <KpiRibbon
            kpis={kpis}
            lastSyncedAt={lastSyncedAt}
            isSyncing={isSyncing}
          />

          {/* Customizable Rearrangeable Widget Grid */}
          <div
            id="workspace-grid"
            className="grid grid-cols-1 gap-5 lg:grid-cols-2"
          >
            {visibleWidgets.map((widget, idx) => (
              <WidgetWrapper
                key={widget.id}
                widget={widget}
                index={idx}
                totalCount={visibleWidgets.length}
                isCustomizing={isCustomizing}
                onMove={handleMoveWidget}
                onDragReorder={handleDragReorder}
                onToggleSpan={handleToggleSpan}
                onToggleVisibility={handleToggleVisibility}
              >
                {renderWidgetBody(widget.id)}
              </WidgetWrapper>
            ))}
          </div>
        </main>

        {/* Right Docked Webhook Chatbot (Desktop persistent beside dashboard, Mobile overlay drawer) */}
        {isChatbotOpen && (
          <>
            <div className="hidden lg:block lg:sticky lg:top-20 lg:h-[calc(100vh-6.5rem)] lg:w-[375px] xl:w-[410px] shrink-0">
              <ChatbotPanel
                messages={chatMessages}
                isSending={isSendingChat}
                autoRefreshAfterWebhook={autoRefreshAfterWebhook}
                onToggleAutoRefreshAfterWebhook={() =>
                  setAutoRefreshAfterWebhook((v) => !v)
                }
                onSendMessage={(txt) => void handleSendChat(txt)}
              />
            </div>

            <div className="fixed inset-y-0 right-0 z-40 w-full max-w-md p-3 lg:hidden">
              <ChatbotPanel
                messages={chatMessages}
                isSending={isSendingChat}
                autoRefreshAfterWebhook={autoRefreshAfterWebhook}
                onToggleAutoRefreshAfterWebhook={() =>
                  setAutoRefreshAfterWebhook((v) => !v)
                }
                onSendMessage={(txt) => void handleSendChat(txt)}
                onCloseMobile={() => setIsChatbotOpen(false)}
              />
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      <EventDetailModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onAskCopilot={(prompt) => void handleSendChat(prompt)}
      />

      <GoogleSheetsModal
        isOpen={isSheetsModalOpen}
        onClose={() => setIsSheetsModalOpen(false)}
        config={sheetConfig}
        user={user}
        hasAccessToken={hasAccessToken}
        discoveredTabs={discoveredTabs}
        syncError={syncError}
        isSyncing={isSyncing}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleLogout={handleGoogleLogout}
        onSaveAndSync={handleSaveAndSyncSheet}
        onResetToSample={handleResetToSample}
      />
    </div>
  );
}
