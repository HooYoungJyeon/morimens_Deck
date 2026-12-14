import Link from 'next/link';
import { gameData } from '@/lib/data';
import type { AwakenerUsage } from '@/lib/compositions';
import { pct } from '@/lib/compositions';
import { ROLE_LABEL, type Composition } from '@/lib/schema';
import { MemberSlots } from './MemberSlots';
import { RealmDot } from './RealmBadge';
import { ShareBar } from './ShareBar';

/** 좌: 캐릭터 사용률. 아바타 대신 영역색 점 + 역할 한 글자 */
export function AwakenerUsageList({ rows }: { rows: AwakenerUsage[] }) {
  const { awakeners } = gameData();
  const max = rows[0]?.usagePct ?? 0;
  return (
    <ol className="bar-list">
      {rows.map((u) => {
        const a = awakeners.get(u.id);
        const role = a?.roles[0];
        return (
          <li key={u.id} className="bar-row">
            <span className="bar-name">
              {a && <RealmDot realm={a.realm} />}
              {role && (
                <span className="role-letter" title={ROLE_LABEL[role]}>
                  {ROLE_LABEL[role].slice(0, 1)}
                </span>
              )}
              <span>{a?.nameKo ?? u.id}</span>
            </span>
            <ShareBar value={u.usagePct} max={max} />
            <span
              className="bar-pct"
              title={`${u.clears.toLocaleString('ko-KR')}회 · ${u.bucketsCovered}/${u.bucketTotal}`}
            >
              {pct(u.usagePct, 1)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** 우: 파티 점유율. 행 전체가 조합 상세 링크 */
export function PartyShareList({ rows }: { rows: Composition[] }) {
  const max = rows[0]?.sharePct ?? 0;
  return (
    <ol className="bar-list">
      {rows.map((c) => (
        <li key={c.id}>
          <Link
            href={`/compositions/${c.id}`}
            className="bar-row party"
            aria-label={`${c.rank}위 조합 ${pct(c.sharePct)} 상세 보기`}
          >
            <span className="rank">{c.rank}</span>
            <MemberSlots members={c.members} />
            <ShareBar value={c.sharePct} max={max} />
            <span className="bar-pct">{pct(c.sharePct)}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
