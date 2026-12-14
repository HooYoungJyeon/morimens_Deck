import { EVIDENCE_LABEL, type Evidence } from '@/lib/evidence';

export function EvidenceBadge({ evidence }: { evidence: Evidence }) {
  return <span className="badge">근거: {EVIDENCE_LABEL[evidence]}</span>;
}
