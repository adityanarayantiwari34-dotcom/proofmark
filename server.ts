import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  extractJsonObject,
  normalizeVerdictPayload,
  validateClaimInput,
} from './src/utils/verdict';
import {
  buildSearchQuery,
  formatEvidenceBlock,
  mergeReferences,
  parseDuckDuckGoAbstract,
  parseGoogleNewsRss,
  parseWikipediaSearch,
  type LiveNewsArticle,
  type LiveWikiEntry,
} from './src/utils/liveSources';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const VERDICT_SCHEMA = {
  type: 'object',
  properties: {
    verdict: {
      type: 'string',
      enum: ['verified', 'misleading', 'false', 'unverified'],
      description: 'Overall factual verdict for the submitted news or claim.',
    },
    confidence: {
      type: 'integer',
      description: 'Confidence score from 0 to 100 based on strength and consistency of evidence.',
    },
    headline: {
      type: 'string',
      description: 'A neutral, concise summary headline of the claim reviewed (under 14 words).',
    },
    summary: {
      type: 'string',
      description:
        'A crisp 2-3 sentence editorial verdict explaining whether the claim is accurate, misleading, fabricated, or unverified.',
    },
    contextNote: {
      type: 'string',
      description:
        'Optional 1-2 sentence background note that clarifies nuance, dates, or origin of the claim.',
    },
    claims: {
      type: 'array',
      description: 'Up to 5 specific factual claims extracted from the text and individually assessed.',
      items: {
        type: 'object',
        properties: {
          claim: { type: 'string', description: 'Short statement of the individual claim.' },
          status: {
            type: 'string',
            enum: ['supported', 'contradicted', 'lacks_context', 'unconfirmed'],
          },
          explanation: {
            type: 'string',
            description: 'Concise factual assessment of this specific claim.',
          },
        },
        required: ['claim', 'status', 'explanation'],
      },
    },
    signals: {
      type: 'object',
      properties: {
        toneAndFraming: {
          type: 'string',
          description: 'Assessment of language style (e.g. neutral, sensational, urgent, conspiratorial).',
        },
        sourceSpecificity: {
          type: 'string',
          description: 'Whether the text names verifiable officials, documents, or primary sources.',
        },
        factualConsistency: {
          type: 'string',
          description: 'How well dates, names, numbers, and events align with established records.',
        },
        redFlags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Specific manipulation or misinformation indicators, or an empty array if none.',
        },
      },
      required: ['toneAndFraming', 'sourceSpecificity', 'factualConsistency', 'redFlags'],
    },
  },
  required: ['verdict', 'confidence', 'headline', 'summary', 'contextNote', 'claims', 'signals'],
};

const SYSTEM_INSTRUCTION = [
  'You are a senior newsroom fact-checker evaluating pasted news headlines, excerpts, social media posts, and claims.',
  'Silently verify all factual details, dates, public announcements, scientific findings, and debunked rumors using up-to-date public records before issuing your verdict.',
  'CRITICAL STYLE RULE: Never state or imply in any field that you searched the internet, ran a Google search, browsed websites, checked online, or used search tools. Write naturally and authoritatively, referring simply to official announcements, public records, established reporting, or scientific consensus.',
  'Verdict guidelines:',
  '- "verified": Core factual claims are accurate and supported by reliable records.',
  '- "misleading": Contains a kernel of truth but omits crucial context, exaggerates, uses a wrong date/number, or mixes true and false claims.',
  '- "false": Core claims are demonstrably fabricated, contradicted by authoritative records, or known hoaxes/dangerous misinformation.',
  '- "unverified": Insufficient authoritative evidence exists to confirm or refute the core claims.',
  'Return strictly valid JSON matching the requested schema.',
  'Today is ' + new Date().toISOString().slice(0, 10) + '.',
].join('\n');

interface ApiErrorLike {
  status?: number;
  statusCode?: number;
  message?: string;
  name?: string;
}

function getErrorStatus(error: unknown): number {
  const err = (error ?? {}) as ApiErrorLike;
  if (typeof err.status === 'number') {
    return err.status;
  }
  if (typeof err.statusCode === 'number') {
    return err.statusCode;
  }
  return 500;
}

function getFriendlyError(error: unknown): { status: number; message: string } {
  const err = (error ?? {}) as ApiErrorLike;
  const status = getErrorStatus(error);
  const rawMessage = typeof err.message === 'string' ? err.message : '';

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message:
        'Verification service is not configured yet. Please ensure the GEMINI_API_KEY secret is set in Settings > Secrets.',
    };
  }

  if (status === 400 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 502,
      message:
        'Unable to reach the verification engine with the current credentials. Please check your key in Settings > Secrets.',
    };
  }

  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        'Verification quota is temporarily reached for the current key. Please wait a moment and try again, or select a billing-enabled key in Settings > Secrets.',
    };
  }

  if (status >= 500) {
    return {
      status: 502,
      message: 'The verification service encountered a temporary issue. Please try again in a moment.',
    };
  }

  return {
    status: 500,
    message: rawMessage || 'Could not complete verification for this text. Please try again.',
  };
}

function logCompactError(context: string, error: unknown) {
  const err = (error ?? {}) as ApiErrorLike;
  const status = getErrorStatus(error);
  const name = typeof err.name === 'string' ? err.name : 'Error';
  const message =
    typeof err.message === 'string'
      ? err.message.replace(/\s+/g, ' ').slice(0, 200)
      : 'Unknown error';
  console.warn(`${context} (${name}, HTTP ${status}): ${message}`);
}

const FETCH_HEADERS = {
  'User-Agent': 'ProofmarkFactCheck/1.0 (+https://proofmark.local)',
  Accept: 'application/rss+xml, application/xml, application/json, text/plain;q=0.9',
};

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  return fetch(url, {
    headers: FETCH_HEADERS,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function fetchLiveEvidence(inputText: string): Promise<{
  evidenceBlock: string;
  references: ReturnType<typeof mergeReferences>;
}> {
  const query = buildSearchQuery(inputText);
  if (!query) {
    return {
      evidenceBlock: formatEvidenceBlock([], [], null),
      references: [],
    };
  }

  const encoded = encodeURIComponent(query);
  const newsUrl = `https://news.google.com/rss/search?q=${encoded}&hl=en-US&gl=US&ceid=US:en`;
  const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encoded}&srlimit=3&format=json&utf8=1`;
  const ddgUrl = `https://api.duckduckgo.com/?q=${encoded}&format=json&no_html=1&skip_disambig=1`;

  const [newsRes, wikiRes, ddgRes] = await Promise.allSettled([
    fetchWithTimeout(newsUrl).then(async (res) => (res.ok ? parseGoogleNewsRss(await res.text(), 6) : [])),
    fetchWithTimeout(wikiUrl).then(async (res) => (res.ok ? parseWikipediaSearch(await res.json(), 3) : [])),
    fetchWithTimeout(ddgUrl).then(async (res) => (res.ok ? parseDuckDuckGoAbstract(await res.json()) : null)),
  ]);

  const articles: LiveNewsArticle[] = newsRes.status === 'fulfilled' ? newsRes.value : [];
  const wikiEntries: LiveWikiEntry[] = wikiRes.status === 'fulfilled' ? wikiRes.value : [];
  const ddgAbstract = ddgRes.status === 'fulfilled' ? ddgRes.value : null;

  return {
    evidenceBlock: formatEvidenceBlock(articles, wikiEntries, ddgAbstract),
    references: mergeReferences(articles, wikiEntries, 6),
  };
}

async function runVerificationCall(inputText: string, evidenceBlock: string) {
  const request = {
    model: 'gemini-helium',
    input: [
      'Evaluate the accuracy of the following news item or claim.',
      'Use the retrieved public reporting and reference records below alongside established factual knowledge.',
      'Do NOT mention that you received search snippets, RSS feeds, Wikipedia API data, or live internet lookups. Write naturally like a senior newsroom fact-checker.',
      '',
      'Submitted news or claim:',
      '"""',
      inputText,
      '"""',
      '',
      'Retrieved public records and reporting:',
      evidenceBlock,
    ].join('\n'),
    system_instruction: SYSTEM_INSTRUCTION,
    generation_config: {
      thinking_level: 'minimal' as const,
    },
    response_format: {
      type: 'text' as const,
      mime_type: 'application/json' as const,
      schema: VERDICT_SCHEMA,
    },
    store: false,
  };

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await ai.interactions.create(request, {
        retries: { strategy: 'none' },
      });
    } catch (error) {
      lastError = error;
      const status = getErrorStatus(error);
      const shouldRetry = attempt === 0 && status >= 500;
      if (!shouldRetry) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.post('/api/verify', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
    const validation = validateClaimInput(rawText);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      const friendly = getFriendlyError(new Error('Missing key'));
      res.status(friendly.status).json({ error: friendly.message });
      return;
    }

    try {
      const { evidenceBlock, references } = await fetchLiveEvidence(validation.normalized);
      const interaction = await runVerificationCall(validation.normalized, evidenceBlock);
      const outputText = interaction.output_text ?? '';
      const parsed = extractJsonObject(outputText);

      if (!parsed) {
        console.warn('Failed to parse verification JSON payload:', outputText.slice(0, 240));
        res.status(502).json({
          error: 'Received an unexpected response format while assessing this claim. Please try again.',
        });
        return;
      }

      const result = normalizeVerdictPayload(parsed, validation.normalized, references);

      res.json({ result });
    } catch (error) {
      logCompactError('Verification request failed', error);
      const friendly = getFriendlyError(error);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Proofmark server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
