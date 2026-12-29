import type { FC } from 'react';

interface HeaderProps {
  onNewCheck: () => void;
  historyCount: number;
}

export const Header: FC<HeaderProps> = ({ onNewCheck, historyCount }) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-rule)] bg-[var(--color-paper)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
        <a
          href="#checker"
          className="font-display text-xl font-semibold tracking-tight text-[var(--color-ink)] whitespace-nowrap shrink-0"
        >
          Proofmark
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--color-ink-muted)]"
        >
          <a
            href="#checker"
            className="hover:text-[var(--color-ink)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Checker
          </a>
          <a
            href="#recent-checks"
            className="hover:text-[var(--color-ink)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Recent Checks{historyCount > 0 ? ` (${historyCount})` : ''}
          </a>
          <a
            href="#verdict-guide"
            className="hover:text-[var(--color-ink)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Verdict Guide
          </a>
        </nav>

        <button
          type="button"
          onClick={onNewCheck}
          className="inline-flex h-9 items-center justify-center rounded-lg bg-[var(--color-accent)] px-4 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          New Check
        </button>
      </div>
    </header>
  );
};
