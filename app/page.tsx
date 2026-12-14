import Link from 'next/link';
import { listDecks } from '@/lib/decks';
import { EvidenceBadge } from './EvidenceBadge';

export default function DeckListPage() {
  const decks = listDecks();

  return (
    <>
      <h1>덱 목록</h1>
      <p className="muted">
        자리표시자 화면입니다. 덱 데이터 모델은 이슈 #2, 기록 입력은 M3에서 붙습니다.
      </p>
      {decks.length === 0 ? (
        <p>등록된 덱이 없습니다.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {decks.map((deck) => (
            <li key={deck.id} className="card">
              <Link href={`/decks/${deck.id}`}>
                <strong>{deck.name}</strong>
              </Link>{' '}
              <EvidenceBadge evidence={deck.evidence} />
              <p>{deck.winPlan}</p>
              <p className="muted">
                {deck.members.join(' · ')} — 갱신 {deck.updatedAt}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
