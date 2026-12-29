import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { ClaimStatus, VerdictLevel } from '../types';

export interface VerdictStyleMeta {
  icon: LucideIcon;
  textClass: string;
  bgClass: string;
  borderClass: string;
  barClass: string;
  label: string;
  description: string;
}

export const VERDICT_STYLES: Record<VerdictLevel, VerdictStyleMeta> = {
  verified: {
    icon: CheckCircle2,
    textClass: 'text-[var(--color-verdict-true)]',
    bgClass: 'bg-[var(--color-verdict-true-bg)]',
    borderClass: 'border-[var(--color-verdict-true-rule)]',
    barClass: 'bg-[var(--color-verdict-true)]',
    label: 'Likely True',
    description:
      'Core factual claims are consistent with established records and official reporting.',
  },
  misleading: {
    icon: AlertTriangle,
    textClass: 'text-[var(--color-verdict-misleading)]',
    bgClass: 'bg-[var(--color-verdict-misleading-bg)]',
    borderClass: 'border-[var(--color-verdict-misleading-rule)]',
    barClass: 'bg-[var(--color-verdict-misleading)]',
    label: 'Misleading',
    description:
      'Contains factual elements mixed with exaggeration, missing context, or outdated figures.',
  },
  false: {
    icon: XCircle,
    textClass: 'text-[var(--color-verdict-false)]',
    bgClass: 'bg-[var(--color-verdict-false-bg)]',
    borderClass: 'border-[var(--color-verdict-false-rule)]',
    barClass: 'bg-[var(--color-verdict-false)]',
    label: 'Likely False',
    description:
      'Central assertions are fabricated, contradicted by evidence, or known misinformation.',
  },
  unverified: {
    icon: HelpCircle,
    textClass: 'text-[var(--color-verdict-unverified)]',
    bgClass: 'bg-[var(--color-verdict-unverified-bg)]',
    borderClass: 'border-[var(--color-verdict-unverified-rule)]',
    barClass: 'bg-[var(--color-verdict-unverified)]',
    label: 'Unverified',
    description:
      'Available evidence is too limited or conflicting to confirm or refute the statement.',
  },
};

export const CLAIM_STATUS_TEXT_CLASS: Record<ClaimStatus, string> = {
  supported: 'text-[var(--color-verdict-true)]',
  contradicted: 'text-[var(--color-verdict-false)]',
  lacks_context: 'text-[var(--color-verdict-misleading)]',
  unconfirmed: 'text-[var(--color-verdict-unverified)]',
};
