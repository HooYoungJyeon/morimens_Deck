import Link from 'next/link';
import { getCatalog, listGuides } from '@/lib/decks';

/** 스토리 보스 가이드 덱 2개 — 첫 화면에서 내려와 "위기 대응 예시"로 남는다 (D19) */
export default function CrisisExamplesPage() {
  const guides = listGuides();
  const { awakeners, monsters } = getCatalog();
  return (
    <>
      <h1>위기 대응 예시</h1>
      <p className="muted">
        스토리 보스 한 종을 기준으로 쓴 턴 카드 예시입니다. 융재금구 통계와는 별개이며, 모든 카드가
        아직 이론 단계입니다.
      </p>
      <ul className="plain">
        {guides.map((g) => (
          <li key={g.id} className="card">
            <p className="muted small">{monsters.get(g.bossId)?.nameKo}</p>
            <Link href={`/decks/${g.id}`}>
              <strong>{g.name}</strong>
            </Link>{' '}
            <span className="badge">{g.deck.confidence}</span>
            <p>{g.deck.winPlan}</p>
            <ul className="mini-slots" aria-label="4인 조합">
              {g.deck.members.map((m) => (
                <li key={m.awakenerId}>
                  <span className="mini-slot">{awakeners.get(m.awakenerId)?.nameKo}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
