import type { Evidence } from './evidence';
import sampleDecks from '@/data/sample/decks.json';

/**
 * 덱 목록 화면용 최소 요약.
 * 실제 데이터 모델(Deck, DeckGuide 등)은 이슈 #2에서 확정한다. 지금은 라우트 뼈대용 자리표시자다.
 */
export interface DeckSummary {
  id: string;
  name: string;
  winPlan: string;
  members: string[];
  evidence: Evidence;
  updatedAt: string;
}

const DECK_ID_PATTERN = /^[a-z0-9-]+$/;

export function isValidDeckId(id: string): boolean {
  return DECK_ID_PATTERN.test(id);
}

export function listDecks(): DeckSummary[] {
  return [...(sampleDecks as DeckSummary[])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getDeck(id: string): DeckSummary | undefined {
  if (!isValidDeckId(id)) return undefined;
  return listDecks().find((deck) => deck.id === id);
}
