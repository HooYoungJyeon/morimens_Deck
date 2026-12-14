/** 근거 등급 (PRD 9.3). 표시 없이 서술하지 않는다. */
export type Evidence = 'verified' | 'reference' | 'theory';

export const EVIDENCE_LABEL: Record<Evidence, string> = {
  verified: '검증됨',
  reference: '참고',
  theory: '이론',
};
