export type VerdictLevel = 'verified' | 'misleading' | 'false' | 'unverified';

export type ClaimStatus = 'supported' | 'contradicted' | 'lacks_context' | 'unconfirmed';

export interface ClaimFinding {
  claim: string;
  status: ClaimStatus;
  explanation: string;
}

export interface AssessmentSignals {
  toneAndFraming: string;
  sourceSpecificity: string;
  factualConsistency: string;
  redFlags: string[];
}

export interface ReferenceItem {
  title: string;
  publication: string;
  url: string;
}

export interface VerificationResult {
  id: string;
  inputText: string;
  headline: string;
  verdict: VerdictLevel;
  verdictLabel: string;
  confidence: number;
  summary: string;
  contextNote: string;
  claims: ClaimFinding[];
  signals: AssessmentSignals;
  references: ReferenceItem[];
  checkedAt: string;
}

export type HistoryFilter = 'all' | VerdictLevel;
