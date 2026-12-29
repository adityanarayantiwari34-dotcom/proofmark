import { useMemo, useState, type FC } from 'react';
import { Search, Trash2 } from 'lucide-react';
import type { HistoryFilter, VerificationResult } from '../types';
import { filterHistory, formatShortDate } from '../utils/verdict';
import { VERDICT_STYLES } from './verdictStyles';

interface HistorySectionProps {
  items: VerificationResult[];
  activeId: string | null;
  onSelect: (item: VerificationResult) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

const FILTER_OPTIONS: Array<{ value: HistoryFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'verified', label: 'Likely True' },
  { value: 'misleading', label: 'Misleading' },
  { value: 'false', label: 'Likely False' },
  { value: 'unverified', label: 'Unverified' },
];

export const HistorySection: FC<HistorySectionProps> = ({
  items,
  activeId,
  onSelect,
  onDelete,
  onClearAll,
}) => {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredItems = useMemo(
    () => filterHistory(items, filter, query),
    [items, filter, query],
  );

  return (
    <section
      id="recent-checks"
      aria-labelledby="recent-checks-heading"
      className="border-t border-[var(--color-rule)] pt-14"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="recent-checks-heading"
            className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[var(--color-ink)]"
          >
            Recent Checks
          </h2>
          <p className="mt-1.5 text-sm text-[var(--color-ink-muted)]">
            Your previous assessments are stored locally on this device for quick reference.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-3 shrink-0">
            {confirmClear ? (
              <>
                <span className="text-xs text-[var(--color-ink-muted)]">Remove all?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="text-sm font-semibold text-[var(--color-verdict-false)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-sm font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-sm font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] underline decoration-[var(--color-rule-strong)] underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
              >
                Clear history
              </button>
            )}
          </div>
        )}
      </div>

      {items.length > 0 && (
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Filter recent checks by verdict"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--color-paper-deep)] p-1"
          >
            {FILTER_OPTIONS.map((opt) => {
              const isSelected = filter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setFilter(opt.value)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-white text-[var(--color-ink)] shadow-xs'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-subtle)]"
              aria-hidden="true"
            />
            <label htmlFor="history-search" className="sr-only">
              Filter checks by keyword
            </label>
            <input
              id="history-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search past checks…"
              className="h-9 w-full rounded-lg border border-[var(--color-rule)] bg-white pl-9 pr-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:border-[var(--color-accent)] focus:outline-none"
            />
          </div>
        </div>
      )}

      <div className="mt-6">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--color-rule-strong)] px-6 py-10 text-center">
            <p className="text-sm font-medium text-[var(--color-ink)]">No checks saved yet</p>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              Paste a headline or claim above to run your first credibility review.
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-xl border border-[var(--color-rule)] bg-white px-6 py-8 text-center">
            <p className="text-sm text-[var(--color-ink-muted)]">
              No saved checks match this filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilter('all');
                setQuery('');
              }}
              className="mt-2 text-sm font-medium text-[var(--color-accent)] hover:underline underline-offset-4 cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-rule)] rounded-xl border border-[var(--color-rule)] bg-white">
            {filteredItems.map((item) => {
              const meta = VERDICT_STYLES[item.verdict];
              const Icon = meta.icon;
              const isActive = item.id === activeId;
              return (
                <li
                  key={item.id}
                  className={`flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    isActive ? 'bg-[var(--color-paper)]/70' : 'hover:bg-[var(--color-paper)]/45'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(item)}
                    className="flex min-w-0 flex-1 items-start gap-3.5 text-left cursor-pointer"
                  >
                    <Icon
                      className={`mt-0.5 h-5 w-5 shrink-0 ${meta.textClass}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-[var(--color-ink)]">
                        {item.headline}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--color-ink-muted)] tabular-nums">
                        <span className={`font-semibold ${meta.textClass}`}>
                          {item.verdictLabel}
                        </span>
                        <span aria-hidden="true" className="mx-2 text-[var(--color-rule-strong)]">
                          ·
                        </span>
                        <span>{item.confidence}% confidence</span>
                        <span aria-hidden="true" className="mx-2 text-[var(--color-rule-strong)]">
                          ·
                        </span>
                        <span>{formatShortDate(item.checkedAt)}</span>
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-3 pl-8 sm:pl-0 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelect(item)}
                      aria-label={`Open report for ${item.headline}`}
                      className="text-xs font-semibold text-[var(--color-accent)] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Delete check for ${item.headline}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--color-ink-subtle)] hover:bg-[var(--color-paper-deep)] hover:text-[var(--color-verdict-false)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
};
