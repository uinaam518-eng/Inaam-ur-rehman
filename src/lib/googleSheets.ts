import { AutomationEvent } from '../types/analytics';
import { parseCsvToRows, parseRowsToEvents } from '../data/sampleEvents';

export interface SheetTabInfo {
  sheetId: number;
  title: string;
}

export interface SheetFetchResult {
  events: AutomationEvent[];
  spreadsheetTitle: string;
  sheetTitle: string;
  tabs: SheetTabInfo[];
  fetchedAt: string;
}

export function parseGoogleSheetReference(input: string): {
  spreadsheetId: string;
  gid: string;
} {
  const trimmed = input.trim();
  if (!trimmed) return { spreadsheetId: '', gid: '' };

  const idMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  const gidMatch = trimmed.match(/[?#&]gid=(\d+)/);

  if (idMatch) {
    return {
      spreadsheetId: idMatch[1],
      gid: gidMatch ? gidMatch[1] : '',
    };
  }

  // Raw spreadsheet ID
  if (/^[a-zA-Z0-9-_]{10,120}$/.test(trimmed)) {
    return { spreadsheetId: trimmed, gid: '' };
  }

  return { spreadsheetId: '', gid: '' };
}

export async function fetchGoogleSheetWithOAuth(
  spreadsheetId: string,
  accessToken: string,
  preferredTabTitle?: string,
  preferredGid?: string
): Promise<SheetFetchResult> {
  // Discover actual tab names first (never assume "Sheet1")
  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=properties.title,sheets.properties(sheetId,title)`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!metaRes.ok) {
    const errBody = await metaRes.json().catch(() => ({}));
    const msg =
      (errBody as { error?: { message?: string } })?.error?.message ||
      `Google Sheets API returned ${metaRes.status}`;
    throw new Error(msg);
  }

  const meta = (await metaRes.json()) as {
    properties?: { title?: string };
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  };

  const tabs: SheetTabInfo[] = (meta.sheets ?? [])
    .map((s) => ({
      sheetId: s.properties?.sheetId ?? 0,
      title: s.properties?.title ?? 'Sheet',
    }))
    .filter((t) => Boolean(t.title));

  if (tabs.length === 0) {
    throw new Error('No worksheet tabs found in this Google Spreadsheet.');
  }

  let selectedTab = tabs[0];
  if (preferredTabTitle && tabs.some((t) => t.title === preferredTabTitle)) {
    selectedTab = tabs.find((t) => t.title === preferredTabTitle)!;
  } else if (preferredGid) {
    const gidNum = Number.parseInt(preferredGid, 10);
    const matched = tabs.find((t) => t.sheetId === gidNum);
    if (matched) selectedTab = matched;
  }

  const range = `${selectedTab.title}!A1:Z5000`;
  const valuesRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!valuesRes.ok) {
    const errBody = await valuesRes.json().catch(() => ({}));
    const msg =
      (errBody as { error?: { message?: string } })?.error?.message ||
      `Failed to read range ${range} (${valuesRes.status})`;
    throw new Error(msg);
  }

  const valuesData = (await valuesRes.json()) as { values?: string[][] };
  const rows = valuesData.values ?? [];
  const events = parseRowsToEvents(rows);

  return {
    events,
    spreadsheetTitle: meta.properties?.title || 'Connected Google Sheet',
    sheetTitle: selectedTab.title,
    tabs,
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchGoogleSheetPublic(
  spreadsheetId: string,
  gid?: string
): Promise<SheetFetchResult> {
  const params = new URLSearchParams({ spreadsheetId });
  if (gid) params.set('gid', gid);

  const res = await fetch(`/api/sheets/public?${params.toString()}`);
  const data = (await res.json()) as {
    ok?: boolean;
    csv?: string;
    fetchedAt?: string;
    error?: string;
  };

  if (!res.ok || !data.csv) {
    throw new Error(data.error || 'Unable to load public Google Sheet.');
  }

  const rows = parseCsvToRows(data.csv);
  const events = parseRowsToEvents(rows);

  return {
    events,
    spreadsheetTitle: 'Google Sheet (Auto-Synced)',
    sheetTitle: gid ? `Tab #${gid}` : 'Active Tab',
    tabs: [],
    fetchedAt: data.fetchedAt || new Date().toISOString(),
  };
}
