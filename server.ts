import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const N8N_WEBHOOK_URL =
  'https://inaamautomations.app.n8n.cloud/webhook-test/ai-business-automation-suite';

const PORT = Number(process.env.PORT) || 3000;

function extractReplyText(payload: unknown): string {
  if (typeof payload === 'string') {
    return payload;
  }
  if (Array.isArray(payload)) {
    if (payload.length === 0) return 'Webhook responded with an empty array.';
    const first = payload[0];
    if (typeof first === 'string') return first;
    if (first && typeof first === 'object') {
      return extractReplyText(first);
    }
    return JSON.stringify(payload, null, 2);
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const candidateKeys = [
      'output',
      'response',
      'reply',
      'message',
      'text',
      'answer',
      'result',
      'summary',
      'content',
    ];
    for (const key of candidateKeys) {
      const val = obj[key];
      if (typeof val === 'string' && val.trim().length > 0) {
        return val;
      }
    }
    if (obj.data && typeof obj.data === 'object') {
      return extractReplyText(obj.data);
    }
    return JSON.stringify(payload, null, 2);
  }
  return String(payload ?? '');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Proxy chatbot messages to the n8n webhook to avoid browser CORS blocks
  app.post('/api/chatbot', async (req, res) => {
    const body = req.body as {
      message?: unknown;
      sessionId?: unknown;
      context?: unknown;
    };

    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const sessionId =
      typeof body?.sessionId === 'string' && body.sessionId.trim()
        ? body.sessionId.trim()
        : 'dashboard-session';

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35000);

    try {
      const webhookRes = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json, text/plain, */*',
        },
        body: JSON.stringify({
          message,
          chatInput: message,
          prompt: message,
          sessionId,
          timestamp: new Date().toISOString(),
          context: body?.context ?? {},
        }),
        signal: controller.signal,
      });

      const rawText = await webhookRes.text();
      let parsed: unknown = rawText;
      try {
        parsed = rawText ? JSON.parse(rawText) : { message: 'Webhook completed with empty body.' };
      } catch {
        parsed = rawText;
      }

      const replyText = extractReplyText(parsed);

      res.status(webhookRes.ok ? 200 : webhookRes.status).json({
        ok: webhookRes.ok,
        status: webhookRes.status,
        replyText,
        rawPayload: parsed,
        receivedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      const errMsg = isAbort
        ? 'Webhook request timed out after 35 seconds.'
        : err instanceof Error
          ? err.message
          : 'Failed to reach n8n webhook.';
      res.status(502).json({
        ok: false,
        status: 502,
        error: errMsg,
        replyText: errMsg,
      });
    } finally {
      clearTimeout(timeout);
    }
  });

  // Fetch public/link-shared Google Sheets as CSV cleanly (strictly restricted to Google Sheets host)
  app.get('/api/sheets/public', async (req, res) => {
    const rawId = typeof req.query.spreadsheetId === 'string' ? req.query.spreadsheetId.trim() : '';
    const rawGid = typeof req.query.gid === 'string' ? req.query.gid.trim() : '';

    if (!rawId || !/^[a-zA-Z0-9-_]{10,120}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid Google Spreadsheet ID.' });
      return;
    }

    if (rawGid && !/^\d{1,20}$/.test(rawGid)) {
      res.status(400).json({ error: 'Invalid sheet gid.' });
      return;
    }

    const csvUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(rawId)}/export?format=csv${
      rawGid ? `&gid=${encodeURIComponent(rawGid)}` : ''
    }`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const sheetRes = await fetch(csvUrl, {
        headers: { Accept: 'text/csv,text/plain,*/*' },
        redirect: 'follow',
        signal: controller.signal,
      });

      const contentType = sheetRes.headers.get('content-type') || '';
      const text = await sheetRes.text();

      if (!sheetRes.ok || contentType.includes('text/html') || text.trim().startsWith('<!DOCTYPE html')) {
        res.status(403).json({
          error:
            'This Google Sheet is private or requires sign-in. Click "Sign in with Google" to read it securely.',
        });
        return;
      }

      res.json({
        ok: true,
        csv: text,
        fetchedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to fetch Google Sheet.',
      });
    } finally {
      clearTimeout(timeout);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
