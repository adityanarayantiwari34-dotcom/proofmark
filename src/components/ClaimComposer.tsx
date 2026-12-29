import { useRef, useState, type FC, type FormEvent, type KeyboardEvent } from 'react';
import { AlertCircle, ArrowRight, ClipboardPaste, RotateCcw } from 'lucide-react';
import { SAMPLE_CLAIMS } from '../data/samples';
import { MAX_CLAIM_LENGTH } from '../utils/verdict';

interface ClaimComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  isLoading: boolean;
  validationError: string | null;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

export const ClaimComposer: FC<ClaimComposerProps> = ({
  value,
  onChange,
  onSubmit,
  onClear,
  isLoading,
  validationError,
  textareaRef,
}) => {
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showPasteNotice = (msg: string) => {
    setPasteNotice(msg);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => setPasteNotice(null), 2600);
  };

  const handlePasteClipboard = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        showPasteNotice('Press Ctrl+V or Cmd+V to paste directly.');
        textareaRef.current?.focus();
        return;
      }
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        onChange(text.slice(0, MAX_CLAIM_LENGTH));
        textareaRef.current?.focus();
      } else {
        showPasteNotice('Clipboard is empty.');
      }
    } catch {
      showPasteNotice('Press Ctrl+V or Cmd+V to paste directly.');
      textareaRef.current?.focus();
    }
  };

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!isLoading) {
      onSubmit();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && !isLoading) {
      event.preventDefault();
      onSubmit();
    }
  };

  const charCount = value.length;
  const nearLimit = charCount > MAX_CLAIM_LENGTH * 0.9;

  return (
    <div className="w-full">
      <form
        onSubmit={handleFormSubmit}
        className="rounded-xl border border-[var(--color-rule-strong)] bg-[var(--color-surface)] p-5 sm:p-6 transition-colors focus-within:border-[var(--color-accent)]"
        noValidate
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <label
            htmlFor="claim-input"
            className="text-sm font-semibold text-[var(--color-ink)]"
          >
            News headline, excerpt, or claim
          </label>
          <span
            className={`font-mono text-xs tabular-nums ${
              nearLimit ? 'text-[var(--color-verdict-false)]' : 'text-[var(--color-ink-subtle)]'
            }`}
          >
            {charCount.toLocaleString()} / {MAX_CLAIM_LENGTH.toLocaleString()}
          </span>
        </div>

        <textarea
          ref={textareaRef}
          id="claim-input"
          name="claim"
          rows={4}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          maxLength={MAX_CLAIM_LENGTH + 200}
          placeholder="Paste a headline, paragraph, forwarded message, or news quote here to verify its accuracy..."
          aria-invalid={Boolean(validationError)}
          aria-describedby={validationError ? 'claim-validation-error' : undefined}
          className="w-full resize-none min-h-[108px] max-h-[320px] bg-transparent text-[15px] sm:text-base leading-relaxed text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)]/80 focus:outline-none disabled:opacity-60"
        />

        {validationError && (
          <div
            id="claim-validation-error"
            role="alert"
            className="mt-2 flex items-start gap-2 text-sm text-[var(--color-verdict-false)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{validationError}</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-rule)] pt-4">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handlePasteClipboard}
              disabled={isLoading}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
              <span>Paste text</span>
            </button>

            {value.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                disabled={isLoading}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}

            {pasteNotice && (
              <span className="text-xs text-[var(--color-ink-subtle)]">{pasteNotice}</span>
            )}
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <span className="hidden sm:inline font-mono text-xs text-[var(--color-ink-subtle)] whitespace-nowrap">
              Ctrl / ⌘ + Enter
            </span>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--color-accent)] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)] transition-colors disabled:opacity-65 disabled:cursor-wait whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{isLoading ? 'Checking…' : 'Check News'}</span>
              {!isLoading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-4 flex flex-col gap-2 text-sm text-[var(--color-ink-muted)] sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-2">
        <span className="text-[var(--color-ink-subtle)]">Try a sample:</span>
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-2">
          {SAMPLE_CLAIMS.map((sample, index) => (
            <span key={sample.id} className="inline-flex items-center gap-3">
              {index > 0 && (
                <span aria-hidden="true" className="hidden sm:inline text-[var(--color-rule-strong)]">
                  ·
                </span>
              )}
              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  onChange(sample.text);
                  textareaRef.current?.focus();
                }}
                className="font-medium text-[var(--color-ink)] underline decoration-[var(--color-rule-strong)] underline-offset-4 hover:decoration-[var(--color-accent)] hover:text-[var(--color-accent)] transition-colors disabled:opacity-50 cursor-pointer text-left"
              >
                {sample.label}
              </button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
