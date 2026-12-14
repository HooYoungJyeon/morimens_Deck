import { EVIDENCE_LABEL } from '@/lib/schema';
import type { GearValue } from '@/lib/gear';

/** 장비 값 하나 + 근거 등급 점(한글 라벨) */
export function GearBadge({ value }: { value: GearValue }) {
  return (
    <span className="gear-line" title={value.source}>
      <span>{value.label}</span>
      <span className={`ev-dot ev-${value.evidence}`}>{EVIDENCE_LABEL[value.evidence]}</span>
    </span>
  );
}

export function Pending() {
  return <span className="pending">세팅 준비 중</span>;
}

export function GearRow({ k, values }: { k: string; values: GearValue[] }) {
  return (
    <div className="gear-line">
      <span className="gear-k">{k}</span>
      {values.length ? values.map((v) => <GearBadge key={v.label} value={v} />) : <Pending />}
    </div>
  );
}
