// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LiveResults } from '@/app/_components/LiveResults';
import { gameData } from '@/lib/data';
import { lintLiveRecommendations } from '@/lib/guides/lint';
import { LIVE_STACKS, scoreLiveTurn, toPercents } from '@/lib/engine/live';
import { LIVE_CAPTION, type LiveTurnState } from '@/lib/schema';

const data = gameData();
const base: LiveTurnState = {
  turn: 1,
  energy: 3,
  handCardIds: ['nautila-c4', 'nautila-c3', '24-c4', 'ogier-c4', 'tawil-c4'],
  enemyIntent: 'ATTACK',
  bossHpBand: 'GT50',
};

describe('손입력 % 스코어링', () => {
  it('비중 합 100, 정수, 1순위부터 정렬', () => {
    const recs = scoreLiveTurn(data, base);
    expect(recs.reduce((a, r) => a + r.weightPct, 0)).toBe(100);
    expect(recs.every((r) => Number.isInteger(r.weightPct))).toBe(true);
    expect(recs.map((r) => r.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(lintLiveRecommendations(recs, LIVE_CAPTION)).toEqual([]);
  });

  it('적 공격 예고 + 1턴이면 방어막·세팅 카드가 1순위', () => {
    const top = scoreLiveTurn(data, base)[0]!;
    expect(top.cardId.startsWith('nautila-')).toBe(true);
    expect(data.cards.get(top.cardId)!.tags).toContain('shield');
    expect(top.reasonChips).toContain('적 공격 대비');
  });

  it('산출력보다 비싼 카드는 거의 0%와 avoid', () => {
    const recs = scoreLiveTurn(data, { ...base, energy: 1 });
    const expensive = recs.find((r) => r.cardId === 'nautila-c3')!;
    expect(expensive.avoid).toBe('산출력 부족');
    expect(expensive.weightPct).toBeLessThanOrEqual(2);
  });

  it('보스 열광 9스택이면 공격 카드는 강한 감점', () => {
    const recs = scoreLiveTurn(data, {
      ...base,
      enemyIntent: 'BUFF',
      stacks: { [LIVE_STACKS.bossFrenzy]: 9 },
    });
    const attack = recs.find((r) => r.cardId === 'ogier-c4')!;
    expect(attack.avoid).toContain('열광');
    expect(recs[0]!.cardId).not.toBe('ogier-c4');
  });

  it('서리 방패가 있으면 다단 히트 카드 감점', () => {
    const recs = scoreLiveTurn(data, { ...base, stacks: { [LIVE_STACKS.bossShield]: 1 } });
    expect(recs.find((r) => r.cardId === '24-c4')!.avoid).toContain('다단');
  });

  it('보스 HP 50% 이하면 공격 카드가 올라간다', () => {
    const state = { ...base, turn: 6, enemyIntent: 'DEFEND' as const, bossHpBand: 'LE50' as const };
    expect(data.cards.get(scoreLiveTurn(data, state)[0]!.cardId)!.tags).toContain('attack');
  });

  it('같은 입력 100회 → 같은 출력', () => {
    const first = JSON.stringify(scoreLiveTurn(data, base));
    for (let i = 0; i < 100; i++) expect(JSON.stringify(scoreLiveTurn(data, base))).toBe(first);
  });

  it('toPercents: 합 100, 나머지는 큰 소수부 → 앞 순서', () => {
    expect(toPercents([1, 1, 1])).toEqual([34, 33, 33]);
    expect(toPercents([0, 0])).toEqual([50, 50]);
    expect(toPercents([])).toEqual([]);
  });

  it('출력에 승률·확률 표현이 없다', () => {
    const text = JSON.stringify(scoreLiveTurn(data, base));
    expect(text).not.toMatch(/승률|확률|최적|정답/);
  });
});

describe('LiveResults 화면', () => {
  it('결과가 있든 없든 고정 캡션을 그린다', () => {
    const { unmount } = render(<LiveResults recs={[]} />);
    expect(screen.getByText(LIVE_CAPTION)).toBeTruthy();
    unmount();
    render(<LiveResults recs={scoreLiveTurn(data, base)} />);
    expect(screen.getByText(LIVE_CAPTION)).toBeTruthy();
  });
});
