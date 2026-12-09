import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  ChevronRight,
  RefreshCw,
  Send,
  Terminal,
  Webhook,
} from 'lucide-react';
import { ChatMessage } from '../types/analytics';

interface ChatbotPanelProps {
  messages: ChatMessage[];
  isSending: boolean;
  autoRefreshAfterWebhook: boolean;
  onToggleAutoRefreshAfterWebhook: () => void;
  onSendMessage: (text: string) => void;
  onCloseMobile?: () => void;
}

const QUICK_PROMPTS = [
  'Summarize all pending approvals and risks',
  'Calculate total value by department',
  'Which events need immediate human review?',
  'Sync latest automation suite status',
];

export function ChatbotPanel({
  messages,
  isSending,
  autoRefreshAfterWebhook,
  onToggleAutoRefreshAfterWebhook,
  onSendMessage,
  onCloseMobile,
}: ChatbotPanelProps) {
  const [input, setInput] = useState('');
  const [expandedPayloadId, setExpandedPayloadId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, isSending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    onSendMessage(trimmed);
    setInput('');
  };

  return (
    <aside
      aria-label="Automation Webhook Chatbot"
      className="glass-panel flex h-full flex-col overflow-hidden rounded-2xl border border-cyan-400/25"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-950/60 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-400/35 bg-cyan-500/15 text-cyan-300">
            <Webhook className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display truncate text-sm font-semibold text-white">
              Automation Suite Copilot
            </h2>
            <p className="truncate font-mono-tabular text-[11px] text-slate-400">
              n8n Webhook Connected
            </p>
          </div>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close chatbot panel"
            className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:text-white lg:hidden"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Sync Preference Strip */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/70 bg-slate-950/40 px-4 py-2 text-[11px] text-slate-400">
        <span className="truncate">Auto-refresh dashboard after response</span>
        <button
          type="button"
          role="switch"
          aria-checked={autoRefreshAfterWebhook}
          onClick={onToggleAutoRefreshAfterWebhook}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 font-medium transition-colors ${
            autoRefreshAfterWebhook
              ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
              : 'border-slate-700 bg-slate-900 text-slate-400'
          }`}
        >
          <RefreshCw className="h-3 w-3" />
          {autoRefreshAfterWebhook ? 'Enabled' : 'Manual'}
        </button>
      </div>

      {/* Messages Feed */}
      <div
        ref={scrollRef}
        className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isError = msg.status === 'error';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  isUser
                    ? 'border border-cyan-400/35 bg-gradient-to-br from-cyan-500/20 to-violet-600/20 text-slate-100'
                    : isError
                      ? 'border border-rose-500/40 bg-rose-950/40 text-rose-200'
                      : 'border border-slate-800 bg-slate-900/85 text-slate-200'
                }`}
              >
                {!isUser && (
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-cyan-300">
                    <Bot className="h-3.5 w-3.5" />
                    <span>Webhook Response</span>
                  </div>
                )}

                <div className="whitespace-pre-wrap break-words">{msg.text}</div>

                {msg.syncedEventsCount !== undefined && msg.syncedEventsCount > 0 && (
                  <div className="mt-2 border-t border-slate-800 pt-1.5 font-mono-tabular text-[11px] text-emerald-300">
                    Dashboard updated with {msg.syncedEventsCount} webhook{' '}
                    {msg.syncedEventsCount === 1 ? 'record' : 'records'}
                  </div>
                )}

                {msg.rawPayload !== undefined && (
                  <div className="mt-2 border-t border-slate-800/80 pt-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedPayloadId(
                          expandedPayloadId === msg.id ? null : msg.id
                        )
                      }
                      className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-slate-400 hover:text-cyan-300"
                    >
                      <Terminal className="h-3 w-3" />
                      {expandedPayloadId === msg.id
                        ? 'Hide Raw Payload'
                        : 'Inspect Raw Payload'}
                    </button>
                    {expandedPayloadId === msg.id && (
                      <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-slate-950 p-2 font-mono-tabular text-[10px] text-cyan-200">
                        {typeof msg.rawPayload === 'string'
                          ? msg.rawPayload
                          : JSON.stringify(msg.rawPayload, null, 2)}
                      </pre>
                    )}
                  </div>
                )}
              </div>

              <span className="mt-1 font-mono-tabular text-[10px] text-slate-500">
                {new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-start">
            <div className="rounded-xl border border-cyan-400/25 bg-slate-900/80 px-3.5 py-2.5 text-xs text-cyan-200">
              Waiting for n8n webhook response...
            </div>
          </div>
        )}
      </div>

      {/* Starter Prompts */}
      <div className="border-t border-slate-800/80 bg-slate-950/40 px-3 py-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isSending}
              onClick={() => onSendMessage(q)}
              className="whitespace-nowrap shrink-0 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1 text-[11px] text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-200 disabled:opacity-40"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-800/90 bg-slate-950/75 p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message AI Automation Suite..."
          className="min-w-0 flex-1 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || isSending}
          aria-label="Send message to webhook"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </aside>
  );
}
