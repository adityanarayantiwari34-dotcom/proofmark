import type { ReferenceItem } from '../types';
import { isSafeHttpUrl } from './verdict';

export interface LiveNewsArticle {
  title: string;
  publication: string;
  publishedAt: string;
  url: string;
}

export interface LiveWikiEntry {
  title: string;
  snippet: string;
  url: string;
}

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'that',
  'this',
  'with',
  'from',
  'into',
  'have',
  'has',
  'had',
  'been',
  'were',
  'was',
  'are',
  'will',
  'would',
  'could',
  'should',
  'about',
  'after',
  'before',
  'over',
  'under',
  'their',
  'there',
  'they',
  'them',
  'then',
  'than',
  'when',
  'where',
  'what',
  'which',
  'while',
  'within',
  'without',
  'breaking',
  'urgent',
  'exclusive',
  'alert',
  'shocking',
  'just',
  'news',
  'report',
  'reports',
  'reported',
  'says',
  'said',
  'according',
  'official',
  'officials',
  'doctors',
  'hiding',
  'secretly',
]);

export function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
    });
}

export function stripHtmlTags(raw: string): string {
  return decodeXmlEntities(raw)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildSearchQuery(text: string): string {
  const cleaned = text
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/^(breaking|urgent|exclusive|alert|watch|viral|rumor)\s*[:\-–—]?\s*/i, '')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return '';
  }

  const tokens = cleaned.split(' ').filter(Boolean);
  const meaningful: string[] = [];
  const seen = new Set<string>();

  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower.length < 3 || STOPWORDS.has(lower) || seen.has(lower)) {
      continue;
    }
    seen.add(lower);
    meaningful.push(token);
    if (meaningful.length >= 10) {
      break;
    }
  }

  if (meaningful.length >= 2) {
    return meaningful.join(' ');
  }

  return tokens.slice(0, 8).join(' ');
}

function extractTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(regex);
  return match ? decodeXmlEntities(match[1]).trim() : '';
}

export function parseGoogleNewsRss(xml: string, limit = 6): LiveNewsArticle[] {
  if (typeof xml !== 'string' || !xml.trim()) {
    return [];
  }

  const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  const seenUrls = new Set<string>();
  const results: LiveNewsArticle[] = [];

  for (const item of items) {
    const rawTitle = stripHtmlTags(extractTag(item, 'title'));
    const rawLink = extractTag(item, 'link').trim();
    const rawSource = stripHtmlTags(extractTag(item, 'source'));
    const rawPubDate = stripHtmlTags(extractTag(item, 'pubDate'));

    if (!rawTitle || !isSafeHttpUrl(rawLink) || seenUrls.has(rawLink)) {
      continue;
    }

    let title = rawTitle;
    let publication = rawSource;
    if (!publication) {
      const dashIdx = rawTitle.lastIndexOf(' - ');
      if (dashIdx > 12) {
        title = rawTitle.slice(0, dashIdx).trim();
        publication = rawTitle.slice(dashIdx + 3).trim();
      } else {
        publication = 'News Outlet';
      }
    } else if (rawTitle.endsWith(` - ${publication}`)) {
      title = rawTitle.slice(0, rawTitle.length - publication.length - 3).trim();
    }

    seenUrls.add(rawLink);
    results.push({
      title,
      publication: publication || 'News Outlet',
      publishedAt: rawPubDate,
      url: rawLink,
    });

    if (results.length >= limit) {
      break;
    }
  }

  return results;
}

export function parseWikipediaSearch(payload: unknown, limit = 3): LiveWikiEntry[] {
  if (!payload || typeof payload !== 'object') {
    return [];
  }
  const typed = payload as {
    query?: {
      search?: Array<{
        title?: unknown;
        snippet?: unknown;
      }>;
    };
  };
  const entries = typed.query?.search;
  if (!Array.isArray(entries)) {
    return [];
  }

  const results: LiveWikiEntry[] = [];
  for (const entry of entries) {
    const title = typeof entry.title === 'string' ? entry.title.trim() : '';
    const snippet = typeof entry.snippet === 'string' ? stripHtmlTags(entry.snippet) : '';
    if (!title) {
      continue;
    }
    const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`;
    results.push({ title, snippet, url });
    if (results.length >= limit) {
      break;
    }
  }

  return results;
}

export function parseDuckDuckGoAbstract(payload: unknown): {
  abstract: string;
  url: string;
  heading: string;
} | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const typed = payload as {
    Abstract?: unknown;
    AbstractURL?: unknown;
    Heading?: unknown;
  };
  const abstract = typeof typed.Abstract === 'string' ? typed.Abstract.trim() : '';
  const url = typeof typed.AbstractURL === 'string' ? typed.AbstractURL.trim() : '';
  const heading = typeof typed.Heading === 'string' ? typed.Heading.trim() : '';

  if (!abstract) {
    return null;
  }

  return {
    abstract,
    url: isSafeHttpUrl(url) ? url : '',
    heading: heading || 'Reference Summary',
  };
}

export function formatEvidenceBlock(
  articles: LiveNewsArticle[],
  wikiEntries: LiveWikiEntry[],
  ddgAbstract: { abstract: string; heading: string } | null,
): string {
  const sections: string[] = [];

  if (articles.length > 0) {
    const lines = articles.map((a, idx) => {
      const datePart = a.publishedAt ? ` (${a.publishedAt})` : '';
      return `${idx + 1}. "${a.title}" — ${a.publication}${datePart}`;
    });
    sections.push(`Recent reporting:\n${lines.join('\n')}`);
  }

  if (wikiEntries.length > 0) {
    const lines = wikiEntries.map(
      (w, idx) => `${idx + 1}. ${w.title}: ${w.snippet || 'Public encyclopedia entry.'}`,
    );
    sections.push(`Reference records:\n${lines.join('\n')}`);
  }

  if (ddgAbstract) {
    sections.push(`Additional summary (${ddgAbstract.heading}): ${ddgAbstract.abstract}`);
  }

  if (sections.length === 0) {
    return 'No matching recent news articles or encyclopedia entries were returned for this query. Weigh carefully whether the claim lacks corroboration, and do not invent citations.';
  }

  return sections.join('\n\n');
}

export function mergeReferences(
  articles: LiveNewsArticle[],
  wikiEntries: LiveWikiEntry[],
  limit = 6,
): ReferenceItem[] {
  const seen = new Set<string>();
  const refs: ReferenceItem[] = [];

  for (const article of articles) {
    if (!isSafeHttpUrl(article.url) || seen.has(article.url)) {
      continue;
    }
    seen.add(article.url);
    refs.push({
      title: article.title,
      publication: article.publication,
      url: article.url,
    });
    if (refs.length >= limit) {
      return refs;
    }
  }

  for (const entry of wikiEntries) {
    if (!isSafeHttpUrl(entry.url) || seen.has(entry.url)) {
      continue;
    }
    seen.add(entry.url);
    refs.push({
      title: entry.title,
      publication: 'Wikipedia',
      url: entry.url,
    });
    if (refs.length >= limit) {
      return refs;
    }
  }

  return refs;
}
