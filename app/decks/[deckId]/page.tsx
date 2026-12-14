import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDeck, listDecks } from '@/lib/decks';
import { EvidenceBadge } from '../../EvidenceBadge';

const GUIDE_SECTIONS = [
  '정체성 / 준비 체크리스트',
  '4인 카드 (역할·투자·대체)',
  '명륜 · 비밀계약 · 포세',
  '턴별 타임라인 (오프닝 → 전개 → 정점 → 마무리)',
  '위기 대응',
  '근거 패널 (내 기록 / 유사 기록 / 이론)',
];

export function generateStaticParams() {
  return listDecks().map((deck) => ({ deckId: deck.id }));
}

export default async function DeckGuidePage({ params }: PageProps<'/decks/[deckId]'>) {
  const { deckId } = await params;
  const deck = getDeck(deckId);
  if (!deck) notFound();

  return (
    <>
      <p>
        <Link href="/">← 덱 목록</Link>
      </p>
      <h1>{deck.name}</h1>
      <EvidenceBadge evidence={deck.evidence} />
      <p>{deck.winPlan}</p>
      <p className="muted">구성: {deck.members.join(' · ')}</p>
      <h2>덱 가이드 상세 (자리표시자)</h2>
      <p className="muted">PRD 11장 화면 구성입니다. 각 섹션은 이후 이슈에서 채웁니다.</p>
      {GUIDE_SECTIONS.map((title) => (
        <section key={title} className="card">
          <h3 style={{ margin: 0 }}>{title}</h3>
          <p className="muted">준비 중</p>
        </section>
      ))}
    </>
  );
}
