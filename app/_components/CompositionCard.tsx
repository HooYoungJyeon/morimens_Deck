import Link from 'next/link';
import { gameData } from '@/lib/data';
import { pct } from '@/lib/compositions';
import type { Composition } from '@/lib/schema';
import { MemberSlots } from './MemberSlots';
import { ShareBar } from './ShareBar';

/** 조합 카드 (§5.3): hero = 1위 전폭, mid = 2~3위, compact 행은 CompositionRow */
export function CompositionCard({
  comp,
  max,
  variant = 'mid',
  onPick,
}: {
  comp: Composition;
  max: number;
  variant?: 'hero' | 'mid';
  onPick?: (id: string) => void;
}) {
  const { aggregate } = gameData();
  return (
    <article className={`card comp-card ${variant}`}>
      <div className="comp-top">
        <span className="rank">{comp.rank}위</span>
        <span className="share">{pct(comp.sharePct)}</span>
      </div>
      <ShareBar value={comp.sharePct} max={max} />
      <MemberSlots members={comp.members} onPick={onPick} />
      {variant === 'hero' && <p className="small">{comp.planLine}</p>}
      <p className="meta num">
        {comp.clears.toLocaleString('ko-KR')}회 클리어 · {comp.bucketsCovered}/{comp.bucketTotal}{' '}
        구역·급 · {aggregate.period}기 {aggregate.since}~{aggregate.until} · Info.kr
      </p>
      <p className="small" style={{ margin: '8px 0 0' }}>
        <Link href={`/compositions/${comp.id}`}>이 조합 보기 →</Link>
      </p>
    </article>
  );
}
