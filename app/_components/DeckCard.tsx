import Link from 'next/link';
import { gameData } from '@/lib/data';
import type { Recommendation } from '@/lib/engine/recommend';
import { ROLE_LABEL } from '@/lib/schema';
import { EvidenceBadge } from '../EvidenceBadge';

/** 3초 답 카드. score는 표시하지 않는다(PRD D7) */
export function DeckCard({ rec, big = false }: { rec: Recommendation; big?: boolean }) {
  const { awakeners } = gameData();
  const c = rec.candidate;
  const name = (id: string) => awakeners.get(id)?.nameKo ?? id;
  return (
    <section className={`card ${big ? 'answer' : ''}`}>
      {big ? (
        <h2 className="deck-title">{c.members.map((m) => name(m.awakenerId)).join(' · ')}</h2>
      ) : (
        <p>
          <b>{c.members.map((m) => name(m.awakenerId)).join(' · ')}</b>
        </p>
      )}
      <p className="small muted">
        {c.members.map((m) => `${name(m.awakenerId)} ${ROLE_LABEL[m.role]}`).join(' · ')}
      </p>
      <p className={big ? 'big' : ''}>{c.winPlan}</p>
      <p>
        <span className="badge strong">{c.confidence}</span>{' '}
        {c.reasonChips.map((chip) => (
          <span key={chip} className="badge">
            {chip}
          </span>
        ))}{' '}
        <EvidenceBadge evidence={c.evidence} />
      </p>
      {rec.substitutions.length > 0 && (
        <p className="small warn">
          대체: {rec.substitutions.map((s) => `${name(s.from)} → ${name(s.to)}`).join(', ')}
        </p>
      )}
      <p className="small muted">{rec.factLine}</p>
      {rec.guideId && (
        <p>
          <Link href={`/decks/${rec.guideId}`}>턴 카드 보기 →</Link>
        </p>
      )}
    </section>
  );
}
