import { describe, expect, it } from 'vitest';
import { EVIDENCE_LABEL } from '@/lib/evidence';
import { getDeck, isValidDeckId, listDecks } from '@/lib/decks';

describe('decks', () => {
  it('샘플 덱이 4인이고 근거 등급이 있다', () => {
    const decks = listDecks();
    expect(decks.length).toBeGreaterThan(0);
    for (const deck of decks) {
      expect(isValidDeckId(deck.id)).toBe(true);
      expect(deck.members).toHaveLength(4);
      expect(Object.keys(EVIDENCE_LABEL)).toContain(deck.evidence);
    }
  });

  it('id로 덱을 찾고, 잘못된 id는 undefined', () => {
    const first = listDecks()[0]!;
    expect(getDeck(first.id)?.id).toBe(first.id);
    expect(getDeck('없는-덱')).toBeUndefined();
    expect(getDeck('../etc/passwd')).toBeUndefined();
  });
});
