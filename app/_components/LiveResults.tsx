import { gameData } from '@/lib/data';
import { LIVE_CAPTION, type LiveRecommendation } from '@/lib/schema';
import { EvidenceBadge } from '../EvidenceBadge';

/**
 * 손입력 % 결과. 고정 캡션을 이 컴포넌트가 항상 그린다(린트 8, PRD 7.4.1).
 * 1순위만 크게, 3순위까지 보인다.
 */
export function LiveResults({ recs }: { recs: LiveRecommendation[] }) {
  const { cards, awakeners } = gameData();
  const label = (id: string) => {
    const c = cards.get(id);
    return c ? `${awakeners.get(c.ownerId)?.nameKo ?? c.ownerId} ${c.nameKo}` : id;
  };
  const [first, ...rest] = recs;
  return (
    <section className="card" aria-live="polite">
      <p className="caption">{LIVE_CAPTION}</p>
      {!first && <p className="muted">손패를 고르세요.</p>}
      {first && (
        <div className="live-top">
          <p className="big">
            {label(first.cardId)} <span className="pct">{first.weightPct}%</span>
          </p>
          <p>
            {first.reasonChips.map((c) => (
              <span key={c} className="badge">
                {c}
              </span>
            ))}{' '}
            <EvidenceBadge evidence={first.evidence} />
          </p>
          {first.avoid && <p className="warn small">✕ {first.avoid}</p>}
        </div>
      )}
      {rest.length > 0 && (
        <ol className="cheat small">
          {rest.slice(0, 2).map((r) => (
            <li key={r.cardId}>
              {r.rank}. {label(r.cardId)} {r.weightPct}%{r.avoid ? ` · ✕ ${r.avoid}` : ''}
            </li>
          ))}
          {rest.length > 2 && (
            <li className="muted">그 밖 {rest.slice(2).reduce((a, r) => a + r.weightPct, 0)}%</li>
          )}
        </ol>
      )}
    </section>
  );
}
