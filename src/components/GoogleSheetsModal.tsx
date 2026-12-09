import React, { useState } from 'react';
import { CheckCircle2, Database, LogOut, RefreshCw, X } from 'lucide-react';
import { User } from 'firebase/auth';
import { SheetConnectionConfig } from '../types/analytics';
import { SheetTabInfo, parseGoogleSheetReference } from '../lib/googleSheets';

interface GoogleSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: SheetConnectionConfig;
  user: User | null;
  hasAccessToken: boolean;
  discoveredTabs: SheetTabInfo[];
  syncError: string | null;
  isSyncing: boolean;
  onGoogleSignIn: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
  onSaveAndSync: (newConfig: SheetConnectionConfig) => Promise<void>;
  onResetToSample: () => void;
}

export function GoogleSheetsModal({
  isOpen,
  onClose,
  config,
  user,
  hasAccessToken,
  discoveredTabs,
  syncError,
  isSyncing,
  onGoogleSignIn,
  onGoogleLogout,
  onSaveAndSync,
  onResetToSample,
}: GoogleSheetsModalProps) {
  const [sheetInput, setSheetInput] = useState(config.spreadsheetInput);
  const [selectedTab, setSelectedTab] = useState(config.sheetTitle);
  const [intervalSec, setIntervalSec] = useState(config.autoRefreshIntervalSec);
  const [isSigningIn, setIsSigningIn] = useState(false);

  if (!isOpen) return null;

  const parsed = parseGoogleSheetReference(sheetInput);

  const handleSignInClick = async () => {
    setIsSigningIn(true);
    try {
      await onGoogleSignIn();
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { spreadsheetId, gid } = parseGoogleSheetReference(sheetInput);
    if (!spreadsheetId) return;

    await onSaveAndSync({
      spreadsheetInput: sheetInput.trim(),
      spreadsheetId,
      gid,
      sheetTitle: selectedTab,
      autoRefreshIntervalSec: intervalSec,
      mode: hasAccessToken ? 'oauth' : 'public_csv',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Configure Google Sheets Database"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-xl rounded-2xl border border-cyan-400/35 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/15 text-cyan-300">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Google Sheets Live Database
              </h2>
              <p className="text-xs text-slate-400">
                Connect your spreadsheet to refresh automatically on every app load
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Google Sign-In Section */}
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/65 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-200">
                Google Workspace Authentication
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                {user && hasAccessToken
                  ? `Signed in as ${user.email || user.displayName} (live Sheets access active)`
                  : user
                    ? `Signed in as ${user.email} — authorize this session to read private sheets`
                    : 'Sign in with Google for private sheets, or paste a link-shared Sheet URL below'}
              </p>
            </div>

            {user && hasAccessToken ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Connected
                </span>
                <button
                  type="button"
                  onClick={onGoogleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={handleSignInClick}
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
                    {isSigningIn ? 'Connecting...' : 'Sign in with Google'}
                  </span>
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Sheet Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="sheet-url-input"
              className="block text-xs font-medium text-slate-300"
            >
              Google Sheet URL or Spreadsheet ID
            </label>
            <input
              id="sheet-url-input"
              type="text"
              value={sheetInput}
              onChange={(e) => setSheetInput(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit"
              className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 font-mono-tabular text-xs text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
            />
            {sheetInput.trim() && !parsed.spreadsheetId && (
              <p className="mt-1 text-xs text-rose-400">
                Enter a valid Google Sheets URL or Spreadsheet ID.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sheet-tab-select"
                className="block text-xs font-medium text-slate-300"
              >
                Worksheet Tab
              </label>
              {discoveredTabs.length > 0 ? (
                <select
                  id="sheet-tab-select"
                  value={selectedTab}
                  onChange={(e) => setSelectedTab(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-cyan-400/50 focus:outline-none"
                >
                  {discoveredTabs.map((tab) => (
                    <option key={tab.sheetId} value={tab.title}>
                      {tab.title}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="sheet-tab-select"
                  type="text"
                  value={selectedTab}
                  onChange={(e) => setSelectedTab(e.target.value)}
                  placeholder="Auto-detected on sync"
                  className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="refresh-cadence"
                className="block text-xs font-medium text-slate-300"
              >
                Auto-Refresh Cadence
              </label>
              <select
                id="refresh-cadence"
                value={intervalSec}
                onChange={(e) => setIntervalSec(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 focus:border-cyan-400/50 focus:outline-none"
              >
                <option value={0}>On App Load Only</option>
                <option value={30}>On Load + Every 30s</option>
                <option value={60}>On Load + Every 60s</option>
                <option value={300}>On Load + Every 5m</option>
              </select>
            </div>
          </div>

          {syncError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-200">
              {syncError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => {
                onResetToSample();
                onClose();
              }}
              className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300 hover:text-white"
            >
              Use Attached Baseline Dataset
            </button>

            <button
              type="submit"
              disabled={!parsed.spreadsheetId || isSyncing}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing Sheet...' : 'Save & Sync Live Sheet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
