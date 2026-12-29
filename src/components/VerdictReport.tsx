import { useState, type FC } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  RotateCcw,
} from 'lucide-react';
import type { VerificationResult } from '../types';
import {
  formatShortDate,
  formatSummaryForClipboard,
  getClaimStatusLabel,
} from '../utils/verdict';
import { CLAIM_STATUS_TEXT_CLASS, VERDICT_STYLES } from './verdictStyles';

interface VerdictReportProps {
  result: VerificationResult;
  onLoadIntoEditor: (text: string) => void;
  onNewCheck: () => void;
}

export const VerdictReport: FC<VerdictReportProps> = ({
  result,
  onLoadIntoEditor,
  onNewCheck,
}) => {
  const [copied, setCopied] = useState(false);
  const [showReferences, setShowReferences] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);

  const meta = VERDICT_STYLES[result.verdict];
  const VerdictIcon = meta.icon;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatSummaryForClipboard(result));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article
      aria-label="Verification report"
      data-testid="verdict-report"
      data-verdict={result.verdict}
      className="animate-report-reveal scroll-mt-24 overflow-hidden rounded-xl border border-[var(--color-rule-strong)] bg-[var(--color-surface)]"
    >
      {/* Semantic verdict masthead */}
      <div className={`border-b ${meta.borderClass} ${meta.bgClass} px-6 py-6 sm:px-8 sm:py-7`}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <div className={`inline-flex items-center gap-2 text-sm font-semibold ${meta.textClass}`}>
              <VerdictIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{result.verdictLabel}</span>
            </div>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-medium tracking-tight text-[var(--color-ink)] text-balance">
              {result.headline}
            </h2>
            <p className="mt-2 text-xs text-[var(--color-ink-muted)] tabular-nums">
              Reviewed {formatShortDate(result.checkedAt)}
              <span aria-hidden="true" className="mx-2 text-[var(--color-rule-strong)]">
                ·
              </span>
              {result.claims.length} {result.claims.length === 1 ? 'claim' : 'claims'} examined
            </p>
          </div>

          <div className="min-w-[152px] shrink-0">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">
                Confidence
              </span>
              <span className={`font-mono text-2xl font-medium tabular-nums ${meta.textClass}`}>
                {result.confidence}%
              </span>
            </div>
            <div
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/10"
              role="progressbar"
              aria-valuenow={result.confidence}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Confidence ${result.confidence} percent`}
            >
              <div
                className={`h-full rounded-full ${meta.barClass} transition-transform duration-300`}
                style={{ width: `${result.confidence}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Summary & body */}
      <div className="px-6 py-7 sm:px-8 sm:py-8">
        <div>
          <h3 className="text-xs font-semibold tracking-wide text-[var(--color-ink-subtle)]">
            Assessment summary
          </h3>
          <p className="mt-2.5 max-w-3xl text-base sm:text-[17px] leading-relaxed text-[var(--color-ink)]">
            {result.summary}
          </p>

          {result.contextNote && (
            <div className="mt-4 border-t border-[var(--color-rule)] pt-4">
              <p className="max-w-3xl text-sm leading-relaxed text-[var(--color-ink-muted)]">
                <span className="font-semibold text-[var(--color-ink)]">Context: </span>
                {result.contextNote}
              </p>
            </div>
          )}
        </div>

        {/* Two-column editorial breakdown */}
        <div className="mt-8 grid grid-cols-1 gap-8 border-t border-[var(--color-rule)] pt-8 lg:grid-cols-12 lg:gap-10">
          {/* Claims list */}
          <div className="lg:col-span-7">
            <h3 className="font-display text-lg font-medium text-[var(--color-ink)]">
              Key claims reviewed
            </h3>

            {result.claims.length > 0 ? (
              <ol className="mt-4 divide-y divide-[var(--color-rule)]">
                {result.claims.map((entry, idx) => (
                  <li key={`${entry.claim}-${idx}`} className="py-4 first:pt-1 last:pb-0">
                    <div className="flex items-start gap-3.5">
                      <span className="mt-0.5 font-mono text-xs tabular-nums text-[var(--color-ink-subtle)] shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-4">
                          <p className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-[var(--color-ink)]">
                            {entry.claim}
                          </p>
                          <span
                            className={`mt-0.5 text-xs font-semibold whitespace-nowrap shrink-0 ${CLAIM_STATUS_TEXT_CLASS[entry.status]}`}
                          >
                            {getClaimStatusLabel(entry.status)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                          {entry.explanation}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-[var(--color-ink-muted)]">
                The submitted text was evaluated as a single overall statement.
              </p>
            )}
          </div>

          {/* Signals dl column */}
          <div className="lg:col-span-5 lg:border-l lg:border-[var(--color-rule)] lg:pl-8">
            <h3 className="font-display text-lg font-medium text-[var(--color-ink)]">
              Editorial signals
            </h3>
            <dl className="mt-4 divide-y divide-[var(--color-rule)] text-sm">
              <div className="py-3.5 first:pt-1">
                <dt className="text-xs font-semibold text-[var(--color-ink-subtle)]">
                  Tone &amp; framing
                </dt>
                <dd className="mt-1 leading-relaxed text-[var(--color-ink)]">
                  {result.signals.toneAndFraming}
                </dd>
              </div>
              <div className="py-3.5">
                <dt className="text-xs font-semibold text-[var(--color-ink-subtle)]">
                  Source specificity
                </dt>
                <dd className="mt-1 leading-relaxed text-[var(--color-ink)]">
                  {result.signals.sourceSpecificity}
                </dd>
              </div>
              <div className="py-3.5">
                <dt className="text-xs font-semibold text-[var(--color-ink-subtle)]">
                  Factual consistency
                </dt>
                <dd className="mt-1 leading-relaxed text-[var(--color-ink)]">
                  {result.signals.factualConsistency}
                </dd>
              </div>
              {result.signals.redFlags.length > 0 && (
                <div className="py-3.5 last:pb-0">
                  <dt className="text-xs font-semibold text-[var(--color-verdict-false)]">
                    Notable cautions
                  </dt>
                  <dd className="mt-1.5">
                    <ul className="space-y-1.5 text-[var(--color-ink)]">
                      {result.signals.redFlags.map((flag) => (
                        <li key={flag} className="leading-relaxed">
                          <span aria-hidden="true" className="mr-2 text-[var(--color-ink-subtle)]">
                            —
                          </span>
                          {flag}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* Quiet disclosures for original text and editorial citations */}
        <div className="mt-8 border-t border-[var(--color-rule)] pt-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <button
              type="button"
              onClick={() => setShowOriginal((v) => !v)}
              aria-expanded={showOriginal}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>{showOriginal ? 'Hide submitted text' : 'View submitted text'}</span>
              {showOriginal ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {result.references.length > 0 && (
              <button
                type="button"
                onClick={() => setShowReferences((v) => !v)}
                aria-expanded={showReferences}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer"
              >
                <span>
                  {showReferences ? 'Hide references' : `Editorial references (${result.references.length})`}
                </span>
                {showReferences ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          {showOriginal && (
            <div className="rounded-lg bg-[var(--color-paper)] p-4 text-sm leading-relaxed text-[var(--color-ink-muted)] whitespace-pre-wrap">
              {result.inputText}
            </div>
          )}

          {showReferences && result.references.length > 0 && (
            <ol className="space-y-2 pt-1 text-sm">
              {result.references.map((ref, idx) => (
                <li key={ref.url} className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs tabular-nums text-[var(--color-ink-subtle)] shrink-0">
                    [{idx + 1}]
                  </span>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 text-[var(--color-ink)] hover:text-[var(--color-accent)] transition-colors"
                  >
                    <span className="underline decoration-[var(--color-rule-strong)] underline-offset-4">
                      {ref.title}
                    </span>
                    <span className="ml-1.5 text-xs text-[var(--color-ink-subtle)] whitespace-nowrap">
                      — {ref.publication}
                    </span>
                    <ArrowUpRight
                      className="ml-1 inline h-3 w-3 align-text-bottom text-[var(--color-ink-subtle)]"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Report footer actions */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-rule)] pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--color-rule-strong)] bg-white px-4 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-paper)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[var(--color-verdict-true)]" aria-hidden="true" />
                  <span>Summary copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy summary</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onLoadIntoEditor(result.inputText)}
              className="inline-flex min-h-[40px] items-center gap-2 px-2 text-sm font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Edit &amp; recheck</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onNewCheck}
            className="inline-flex min-h-[40px] items-center px-2 text-sm font-semibold text-[var(--color-accent)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Check another claim
          </button>
        </div>
      </div>
    </article>
  );
};
