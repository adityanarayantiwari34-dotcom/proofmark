import type { FC } from 'react';
import type { VerdictLevel } from '../types';
import { VERDICT_STYLES } from './verdictStyles';

const ORDERED_VERDICTS: VerdictLevel[] = ['verified', 'misleading', 'false', 'unverified'];

export const VerdictGuide: FC = () => {
  return (
    <section
      id="verdict-guide"
      aria-labelledby="verdict-guide-heading"
      className="border-t border-[var(--color-rule)] pt-9"
    >
      <div className="max-w-2xl">
        <h2
          id="verdict-guide-heading"
          className="font-display text-2xl sm:text-[26px] font-medium tracking-tight text-[var(--color-ink)]"
        >
          Verdict Guide
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-muted)]">
          Every submission receives one of four standardized ratings alongside a confidence score
          and a plain-language breakdown of the individual claims inside it.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-5 border-t border-[var(--color-rule)] pt-5 sm:grid-cols-2 lg:grid-cols-4">
        {ORDERED_VERDICTS.map((key) => {
          const meta = VERDICT_STYLES[key];
          const Icon = meta.icon;
          return (
            <div key={key} className="flex flex-col">
              <div className={`inline-flex items-center gap-2 text-sm font-semibold ${meta.textClass}`}>
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{meta.label}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                {meta.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
};
