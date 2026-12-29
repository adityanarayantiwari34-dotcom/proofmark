/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import type { VerificationResult } from './types';
import { validateClaimInput } from './utils/verdict';
import { Header } from './components/Header';
import { ClaimComposer } from './components/ClaimComposer';
import { AnalyzingPanel } from './components/AnalyzingPanel';
import { VerdictReport } from './components/VerdictReport';
import { HistorySection } from './components/HistorySection';
import { VerdictGuide } from './components/VerdictGuide';

const STORAGE_KEY = 'proofmark_history_v1';
const MAX_HISTORY_ITEMS = 30;

function loadHistory(): VerificationResult[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as VerificationResult[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [inputText, setInputText] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeResult, setActiveResult] = useState<VerificationResult | null>(null);
  const [history, setHistory] = useState<VerificationResult[]>(() => loadHistory());

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const resultAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [history]);

  const scrollToResult = () => {
    window.requestAnimationFrame(() => {
      resultAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleSubmit = async () => {
    const check = validateClaimInput(inputText);
    if (!check.valid) {
      setValidationError(check.error ?? 'Please enter a valid claim.');
      setApiError(null);
      textareaRef.current?.focus();
      return;
    }

    setValidationError(null);
    setApiError(null);
    setActiveResult(null);
    setIsLoading(true);
    scrollToResult();

    try {
      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: check.normalized }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        result?: VerificationResult;
        error?: string;
      };

      if (!response.ok || !payload.result) {
        setApiError(
          payload.error || 'Unable to complete verification right now. Please try again.',
        );
        return;
      }

      const verified = payload.result;
      setActiveResult(verified);
      setHistory((prev) => [verified, ...prev.filter((item) => item.id !== verified.id)].slice(0, MAX_HISTORY_ITEMS));
      scrollToResult();
    } catch {
      setApiError(
        'Could not reach the verification service. Please check your connection and try again.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    setInputText('');
    setValidationError(null);
    setApiError(null);
    textareaRef.current?.focus();
  };

  const handleNewCheck = () => {
    setInputText('');
    setValidationError(null);
    setApiError(null);
    setActiveResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => textareaRef.current?.focus(), 180);
  };

  const handleLoadIntoEditor = (text: string) => {
    setInputText(text);
    setValidationError(null);
    setApiError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => textareaRef.current?.focus(), 180);
  };

  const handleSelectHistory = (item: VerificationResult) => {
    setActiveResult(item);
    setApiError(null);
    setValidationError(null);
    scrollToResult();
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeResult?.id === id) {
      setActiveResult(null);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    setActiveResult(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      <Header onNewCheck={handleNewCheck} historyCount={history.length} />

      <main id="checker" className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8 pb-16 pt-8 sm:pt-10">
        {/* Hero & Focal Prompt Box */}
        <section aria-labelledby="hero-heading" className="max-w-4xl mx-auto">
          <p className="text-xs font-semibold tracking-wide text-[var(--color-ink-subtle)]">
            Independent claim review &amp; factual verification
          </p>
          <h1
            id="hero-heading"
            className="mt-2 font-display text-[clamp(2.15rem,4.1vw,3.35rem)] font-medium leading-[1.08] tracking-tight text-[var(--color-ink)] text-balance"
          >
            Check whether a news story holds up.
          </h1>
          <p className="mt-2.5 max-w-2xl text-base leading-relaxed text-[var(--color-ink-muted)]">
            Paste a headline, article excerpt, or forwarded claim below to get a clear verdict,
            confidence score, and claim-by-claim review.
          </p>

          <div className="mt-6">
            <ClaimComposer
              value={inputText}
              onChange={(val) => {
                setInputText(val);
                if (validationError) setValidationError(null);
              }}
              onSubmit={handleSubmit}
              onClear={handleClear}
              isLoading={isLoading}
              validationError={validationError}
              textareaRef={textareaRef}
            />
          </div>
        </section>

        {/* Active Review Area */}
        <div
          ref={resultAnchorRef}
          className={`mx-auto max-w-4xl scroll-mt-24 ${
            isLoading || apiError || activeResult ? 'mt-8' : 'mt-0'
          }`}
        >
          {isLoading && <AnalyzingPanel />}

          {!isLoading && apiError && (
            <div
              role="alert"
              className="animate-report-reveal flex flex-col gap-4 rounded-xl border border-[var(--color-verdict-false-rule)] bg-[var(--color-verdict-false-bg)] p-6 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-verdict-false)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-[var(--color-verdict-false)]">
                    Verification could not be completed
                  </p>
                  <p className="mt-1 text-sm text-[var(--color-ink)]">{apiError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSubmit}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[var(--color-verdict-false-rule)] bg-white px-4 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-paper)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Try again</span>
              </button>
            </div>
          )}

          {!isLoading && activeResult && (
            <VerdictReport
              result={activeResult}
              onLoadIntoEditor={handleLoadIntoEditor}
              onNewCheck={handleNewCheck}
            />
          )}
        </div>

        {/* Verdict Guide & Archive */}
        <div className="mt-9 space-y-14">
          <VerdictGuide />
          <HistorySection
            items={history}
            activeId={activeResult?.id ?? null}
            onSelect={handleSelectHistory}
            onDelete={handleDeleteHistory}
            onClearAll={handleClearHistory}
          />
        </div>
      </main>

      <footer className="border-t border-[var(--color-rule)] py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 text-xs text-[var(--color-ink-subtle)]">
          <p className="font-display text-sm font-medium text-[var(--color-ink)]">Proofmark</p>
          <p>
            Automated credibility assessments assist critical reading — confirm high-stakes stories
            with primary official statements.
          </p>
          <p className="tabular-nums">© {new Date().getFullYear()} Proofmark</p>
        </div>
      </footer>
    </div>
  );
}
