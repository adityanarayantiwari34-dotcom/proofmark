import { useEffect, useState, type FC } from 'react';

const REVIEW_STEPS = [
  'Reading and separating core claims',
  'Evaluating factual consistency and dates',
  'Reviewing tone, framing, and attribution',
  'Preparing structured assessment',
];

export const AnalyzingPanel: FC = () => {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev < REVIEW_STEPS.length - 1 ? prev + 1 : prev));
    }, 1800);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section
      aria-live="polite"
      aria-busy="true"
      className="animate-report-reveal rounded-xl border border-[var(--color-rule)] bg-[var(--color-surface)] p-6 sm:p-8"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[var(--color-ink-subtle)]">
            Review in progress
          </p>
          <h2 className="mt-1 font-display text-2xl font-medium text-[var(--color-ink)]">
            Assessing submitted statement
          </h2>
          <p className="mt-1.5 text-sm text-[var(--color-ink-muted)]">
            {REVIEW_STEPS[stepIndex]}
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[var(--color-ink-subtle)] whitespace-nowrap">
          Step {stepIndex + 1} of {REVIEW_STEPS.length}
        </span>
      </div>

      <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-[var(--color-paper-deep)]">
        <div className="animate-progress-sweep h-full w-1/3 rounded-full bg-[var(--color-accent)]" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[var(--color-rule)] pt-5 sm:grid-cols-2 lg:grid-cols-4">
        {REVIEW_STEPS.map((label, idx) => {
          const isComplete = idx < stepIndex;
          const isCurrent = idx === stepIndex;
          return (
            <div key={label} className="flex items-start gap-2.5 text-xs leading-snug">
              <span
                className={`font-mono tabular-nums shrink-0 ${
                  isComplete || isCurrent
                    ? 'font-medium text-[var(--color-ink)]'
                    : 'text-[var(--color-ink-subtle)]'
                }`}
              >
                0{idx + 1}
              </span>
              <span
                className={
                  isCurrent
                    ? 'font-medium text-[var(--color-ink)]'
                    : isComplete
                      ? 'text-[var(--color-ink-muted)]'
                      : 'text-[var(--color-ink-subtle)]'
                }
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
};
