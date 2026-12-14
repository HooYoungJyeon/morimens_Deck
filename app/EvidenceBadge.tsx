import { EVIDENCE_LABEL, type Evidence } from '@/lib/schema';

export function EvidenceBadge({ evidence }: { evidence: Evidence }) {
  return <span className={`badge ev-${evidence}`}>{EVIDENCE_LABEL[evidence]}</span>;
}
