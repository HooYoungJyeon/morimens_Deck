import Link from 'next/link';
import { getCatalog, listGuides } from '@/lib/decks';

export default function DeckListPage() {
  const guides = listGuides();
  const { awakeners, monsters } = getCatalog();

  return (
    <>
      <h1>덱 목록</h1>
      <p className="muted">보스를 고르고 덱 카드를 누르면 턴 카드가 나옵니다.</p>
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
