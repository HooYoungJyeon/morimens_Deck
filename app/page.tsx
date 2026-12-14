import Link from 'next/link';
import { getCatalog, listGuides } from '@/lib/decks';

export default function DeckListPage() {
  const guides = listGuides();
  const { awakeners, monsters } = getCatalog();

  return (
    <>
      <div className="tap-grid home-links">
        <Link className="card" href="/plan">
          <b>덱 추천</b>
          <br />
          <span className="small muted">대상을 고르면 1순위 덱</span>
        </Link>
        <Link className="card" href="/live">
          <b>전투 중</b>
          <br />
          <span className="small muted">손패를 누르면 카드별 비중</span>
        </Link>
        <Link className="card" href="/roster">
          <b>내 로스터</b>
          <br />
          <span className="small muted">보유 각성체 입력</span>
        </Link>
      </div>
      <h1>덱 가이드</h1>
      <p className="muted">덱 카드를 누르면 턴 카드가 나옵니다.</p>
      <ul className="plain">
        {guides.map((g) => (
          <li key={g.id} className="card">
            <p className="muted small">{monsters.get(g.bossId)?.nameKo}</p>
            <Link href={`/decks/${g.id}`}>
              <strong>{g.name}</strong>
            </Link>{' '}
            <span className="badge">{g.deck.confidence}</span>
            <p>{g.deck.winPlan}</p>
            <p className="muted small">
              {g.deck.members.map((m) => awakeners.get(m.awakenerId)?.nameKo).join(' · ')}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
