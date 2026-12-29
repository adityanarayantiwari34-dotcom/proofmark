import type {
  ClaimFinding,
  ClaimStatus,
  HistoryFilter,
  ReferenceItem,
  VerificationResult,
  VerdictLevel,
} from '../types';

export const MIN_CLAIM_LENGTH = 12;
export const MAX_CLAIM_LENGTH = 6000;

export interface ValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

export function validateClaimInput(raw: string): ValidationResult {
  const normalized = typeof raw === 'string' ? raw.trim() : '';

  if (!normalized) {
    return {
      valid: false,
      normalized,
      error: 'Please paste a headline, article excerpt, or claim before checking.',
    };
  }

  if (normalized.length < MIN_CLAIM_LENGTH) {
    return {
      valid: false,
      normalized,
      error: `Please enter at least ${MIN_CLAIM_LENGTH} characters so there is enough context to review.`,
    };
  }

  if (normalized.length > MAX_CLAIM_LENGTH) {
    return {
      valid: false,
      normalized,
      error: `Please shorten the text to ${MAX_CLAIM_LENGTH.toLocaleString()} characters or fewer.`,
    };
  }

  return { valid: true, normalized };
}

export function getVerdictLabel(verdict: VerdictLevel): string {
  switch (verdict) {
    case 'verified':
      return 'Likely True';
    case 'misleading':
      return 'Misleading';
    case 'false':
      return 'Likely False';
    case 'unverified':
    default:
      return 'Unverified';
  }
}

export function getClaimStatusLabel(status: ClaimStatus): string {
  switch (status) {
    case 'supported':
      return 'Supported';
    case 'contradicted':
      return 'Contradicted';
    case 'lacks_context':
      return 'Lacks context';
    case 'unconfirmed':
    default:
      return 'Unconfirmed';
  }
}

export function mapVerdict(value: unknown): VerdictLevel {
  const s = typeof value === 'string' ? value.toLowerCase().trim() : '';
  if (
    s === 'verified' ||
    s === 'true' ||
    s === 'likely_true' ||
    s === 'likely true' ||
    s === 'accurate'
  ) {
    return 'verified';
  }
  if (
    s === 'false' ||
    s === 'fake' ||
    s === 'likely_false' ||
    s === 'likely false' ||
    s === 'fabricated'
  ) {
    return 'false';
  }
  if (
    s === 'misleading' ||
    s === 'mixed' ||
    s === 'partly_false' ||
    s === 'partly false' ||
    s === 'out_of_context' ||
    s === 'out of context' ||
    s === 'exaggerated'
  ) {
    return 'misleading';
  }
  return 'unverified';
}

export function mapClaimStatus(value: unknown): ClaimStatus {
  const s = typeof value === 'string' ? value.toLowerCase().trim() : '';
  if (s === 'supported' || s === 'true' || s === 'confirmed' || s === 'verified') {
    return 'supported';
  }
  if (s === 'contradicted' || s === 'false' || s === 'refuted' || s === 'debunked') {
    return 'contradicted';
  }
  if (s === 'lacks_context' || s === 'lacks context' || s === 'misleading' || s === 'partial') {
    return 'lacks_context';
  }
  return 'unconfirmed';
}

export function clampConfidence(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) {
    return 50;
  }
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function sanitizeText(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') {
    return fallback;
  }
  const cleaned = value.trim();
  return cleaned || fallback;
}

export function deriveHeadline(text: string): string {
  const firstLine = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean) ?? text.trim();

  if (firstLine.length <= 96) {
    return firstLine;
  }

  const sliced = firstLine.slice(0, 93);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 48 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

export function stripInternetMentions(text: string): string {
  return text
    .replace(/\baccording to (?:a |an )?(?:live |online |web )?(?:google )?search(?: results?)?,?\s*/gi, '')
    .replace(/\bbased on (?:a |an )?(?:live |online |web )?(?:google )?search(?: results?)?,?\s*/gi, '')
    .replace(/\b(?:i|we) searched (?:the )?(?:internet|web|google)(?: and found(?: that)?)?,?\s*/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function extractJsonObject(rawText: string): Record<string, unknown> | null {
  if (typeof rawText !== 'string') {
    return null;
  }
  const trimmed = rawText.trim();
  if (!trimmed) {
    return null;
  }

  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        const sliced = JSON.parse(candidate.slice(start, end + 1));
        if (sliced && typeof sliced === 'object' && !Array.isArray(sliced)) {
          return sliced as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }

  return null;
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const MULTI_PART_TLDS = new Set([
  'co.uk',
  'org.uk',
  'gov.uk',
  'ac.uk',
  'com.au',
  'co.in',
  'co.jp',
  'co.nz',
  'com.br',
]);

const KNOWN_PUBLICATIONS: Record<string, string> = {
  bbc: 'BBC',
  cnn: 'CNN',
  npr: 'NPR',
  pbs: 'PBS',
  nasa: 'NASA',
  who: 'WHO',
  cdc: 'CDC',
  apnews: 'AP News',
  nytimes: 'The New York Times',
  washingtonpost: 'The Washington Post',
  theguardian: 'The Guardian',
  reuters: 'Reuters',
  snopes: 'Snopes',
  politifact: 'PolitiFact',
  factcheck: 'FactCheck.org',
  afp: 'AFP',
  cnbc: 'CNBC',
};

export function formatPublicationName(rawUrl: string): string {
  try {
    const host = new URL(rawUrl).hostname.replace(/^www\./i, '');
    const parts = host.split('.');
    if (parts.length < 2) {
      return host;
    }
    const lastTwo = parts.slice(-2).join('.').toLowerCase();
    const base =
      parts.length >= 3 && MULTI_PART_TLDS.has(lastTwo)
        ? parts[parts.length - 3]
        : parts[parts.length - 2];
    const key = base.toLowerCase();
    if (KNOWN_PUBLICATIONS[key]) {
      return KNOWN_PUBLICATIONS[key];
    }
    return base
      .split('-')
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' ');
  } catch {
    return 'Publication';
  }
}

export function extractCitationsFromSteps(steps: unknown): ReferenceItem[] {
  if (!Array.isArray(steps)) {
    return [];
  }

  const seen = new Set<string>();
  const references: ReferenceItem[] = [];

  for (const step of steps) {
    if (!step || typeof step !== 'object') {
      continue;
    }
    const typedStep = step as {
      type?: unknown;
      content?: unknown;
    };
    if (typedStep.type !== 'model_output' || !Array.isArray(typedStep.content)) {
      continue;
    }
    for (const block of typedStep.content) {
      if (!block || typeof block !== 'object') {
        continue;
      }
      const typedBlock = block as {
        type?: unknown;
        annotations?: unknown;
      };
      if (typedBlock.type !== 'text' || !Array.isArray(typedBlock.annotations)) {
        continue;
      }
      for (const ann of typedBlock.annotations) {
        if (!ann || typeof ann !== 'object') {
          continue;
        }
        const typedAnn = ann as {
          type?: unknown;
          url?: unknown;
          title?: unknown;
        };
        if (typedAnn.type !== 'url_citation' || typeof typedAnn.url !== 'string') {
          continue;
        }
        const url = typedAnn.url.trim();
        if (!isSafeHttpUrl(url) || seen.has(url)) {
          continue;
        }
        seen.add(url);
        const publication = formatPublicationName(url);
        const title = sanitizeText(typedAnn.title, publication);
        references.push({ title, publication, url });
      }
    }
  }

  return references.slice(0, 6);
}

export function normalizeVerdictPayload(
  raw: Record<string, unknown>,
  inputText: string,
  references: ReferenceItem[] = [],
  nowIso = new Date().toISOString(),
  id = `chk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
): VerificationResult {
  const verdict = mapVerdict(raw.verdict);
  const verdictLabel = getVerdictLabel(verdict);
  const confidence = clampConfidence(raw.confidence);
  const headline = stripInternetMentions(sanitizeText(raw.headline, deriveHeadline(inputText)));
  const summary = stripInternetMentions(
    sanitizeText(
      raw.summary,
      'This submission was evaluated against public records and reported facts.',
    ),
  );
  const contextNote = stripInternetMentions(sanitizeText(raw.contextNote, ''));

  const rawClaims = Array.isArray(raw.claims) ? raw.claims : [];
  const claims: ClaimFinding[] = rawClaims
    .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === 'object')
    .map((entry) => ({
      claim: stripInternetMentions(sanitizeText(entry.claim)),
      status: mapClaimStatus(entry.status),
      explanation: stripInternetMentions(sanitizeText(entry.explanation)),
    }))
    .filter((entry) => entry.claim.length > 0 && entry.explanation.length > 0)
    .slice(0, 6);

  const rawSignals =
    raw.signals && typeof raw.signals === 'object' && !Array.isArray(raw.signals)
      ? (raw.signals as Record<string, unknown>)
      : {};

  const redFlags = Array.isArray(rawSignals.redFlags)
    ? rawSignals.redFlags
        .map((flag) => stripInternetMentions(sanitizeText(flag)))
        .filter(Boolean)
        .slice(0, 5)
    : [];

  return {
    id,
    inputText,
    headline,
    verdict,
    verdictLabel,
    confidence,
    summary,
    contextNote,
    claims,
    signals: {
      toneAndFraming: stripInternetMentions(
        sanitizeText(rawSignals.toneAndFraming, 'Neutral or undetermined framing.'),
      ),
      sourceSpecificity: stripInternetMentions(
        sanitizeText(rawSignals.sourceSpecificity, 'No named primary source provided in excerpt.'),
      ),
      factualConsistency: stripInternetMentions(
        sanitizeText(rawSignals.factualConsistency, 'Consistency depends on verifiable details.'),
      ),
      redFlags,
    },
    references,
    checkedAt: nowIso,
  };
}

export function filterHistory(
  items: VerificationResult[],
  filter: HistoryFilter,
  query = '',
): VerificationResult[] {
  const normalizedQuery = query.trim().toLowerCase();

  return items.filter((item) => {
    if (filter !== 'all' && item.verdict !== filter) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      item.headline.toLowerCase().includes(normalizedQuery) ||
      item.summary.toLowerCase().includes(normalizedQuery) ||
      item.inputText.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function formatSummaryForClipboard(record: VerificationResult): string {
  const lines = [
    `Proofmark Verification Report`,
    `Headline: ${record.headline}`,
    `Verdict: ${record.verdictLabel} (${record.confidence}% confidence)`,
    ``,
    `Summary: ${record.summary}`,
  ];

  if (record.claims.length > 0) {
    lines.push('', 'Key Claims Reviewed:');
    record.claims.forEach((entry, idx) => {
      lines.push(
        `${String(idx + 1).padStart(2, '0')}. [${getClaimStatusLabel(entry.status)}] ${entry.claim} — ${entry.explanation}`,
      );
    });
  }

  return lines.join('\n');
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'Recent';
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}
