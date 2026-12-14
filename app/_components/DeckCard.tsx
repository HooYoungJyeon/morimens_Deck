import Link from 'next/link';
import { gameData, topCompositions } from '@/lib/data';
import { comboKey, type Recommendation } from '@/lib/engine/recommend';
import { ROLE_LABEL } from '@/lib/schema';
import { EvidenceBadge } from '../EvidenceBadge';

/** 3초 답 카드. score는 표시하지 않는다(PRD D7) */
export function DeckCard({ rec, big = false }: { rec: Recommendation; big?: boolean }) {
  const { awakeners } = gameData();
  const c = rec.candidate;
  const name = (id: string) => awakeners.get(id)?.nameKo ?? id;
  const key = comboKey(c.members.map((m) => m.awakenerId));
  const compId = topCompositions().items.find((x) => x.key === key)?.id;
  return (
    <section className={`card ${big ? 'answer' : ''}`}>
      {big && <h2 className="deck-title sr-only">지금 조건에서 1순위 조합</h2>}
      <ul className="mini-slots" aria-label="4인 조합">
        {c.members.map((m) => {
          const sub = rec.substitutions.find((x) => x.to === m.awakenerId);
          return (
            <li key={m.awakenerId}>
              <span className="mini-slot">
                <span>
                  {name(m.awakenerId)}
                  <br />
                  <span className="muted">
                    {ROLE_LABEL[m.role]}
                    {sub ? ' · 대체' : ''}
                  </span>
                </span>
              </span>
            </li>
          );
        })}
      </ul>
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
      {(rec.guideId || compId) && (
        <p>
          {compId && <Link href={`/compositions/${compId}`}>조합 상세 →</Link>}
          {compId && rec.guideId ? ' · ' : null}
          {rec.guideId && <Link href={`/decks/${rec.guideId}`}>턴 카드 보기 →</Link>}
        </p>
      )}
    </section>
  );
}
