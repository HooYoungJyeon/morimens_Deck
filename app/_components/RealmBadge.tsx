import { REALM_LABEL } from '@/lib/compositions';
import type { Realm } from '@/lib/schema';

/** 영역 배지: 색 점 + 한글 라벨 (색만으로 구분하지 않는다) */
export function RealmBadge({ realm }: { realm: Realm }) {
  return (
    <span className={`realm realm-${realm}`}>
      <span className="realm-dot" aria-hidden="true" />
      {REALM_LABEL[realm]}
    </span>
  );
}

export function RealmDot({ realm }: { realm: Realm }) {
  return (
    <span className={`realm-dot realm-${realm}`} title={REALM_LABEL[realm]} aria-hidden="true" />
  );
}
