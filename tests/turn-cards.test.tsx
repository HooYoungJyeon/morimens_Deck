// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TurnCards } from '@/app/_components/TurnCards';
import { gameData } from '@/lib/data';
import { budgetIssues, validateAll } from '@/lib/guides/load';
import { BUDGET, cheatsheetLines } from '@/lib/guides/format';

const guide = gameData().guides.find((g) => g.id === 'mountain-parasite-tulu')!;
afterEach(cleanup);

describe('TurnCards', () => {
  it('기본은 치트시트: 카드 5줄 + 금지 1줄', () => {
    render(<TurnCards cards={guide.playCards} />);
    const items = screen.getByLabelText('치트시트').querySelectorAll('li');
    expect(items).toHaveLength(6);
    expect(items[0]!.textContent).toBe('1턴  보스 열광 10스택 → 신왕·툴루 불멸의 비문');
    expect(items[5]!.textContent).toMatch(/^금지: /);
  });

  it('한 장씩: 방향키·숫자키·버튼·스와이프로 넘기고 끝에서 멈춘다', () => {
    render(<TurnCards cards={guide.playCards} />);
    fireEvent.click(screen.getByRole('tab', { name: '한 장씩' }));
    const cue = () => document.querySelector('.play-cue')!.textContent;
    expect(cue()).toBe(guide.playCards[0]!.cue);
    expect((screen.getByRole('button', { name: '◀ 이전' }) as HTMLButtonElement).disabled).toBe(
      true,
    );

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(cue()).toBe(guide.playCards[1]!.cue);
    fireEvent.keyDown(window, { key: '5' });
    expect(cue()).toBe(guide.playCards[4]!.cue);
    fireEvent.click(screen.getByRole('button', { name: '다음 ▶' }));
    expect(cue()).toBe(guide.playCards[4]!.cue);

    const card = document.querySelector('.play-card')!;
    fireEvent.touchStart(card, { touches: [{ clientX: 100 }] });
    fireEvent.touchEnd(card, { changedTouches: [{ clientX: 200 }] });
    expect(cue()).toBe(guide.playCards[3]!.cue);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(cue()).toBe(guide.playCards[2]!.cue);
  });
});

describe('글자 예산 (PRD 9.1)', () => {
  const { catalog } = validateAll();

  it('모든 가이드가 3초 120자·치트시트 250자 이내', () => {
    for (const g of gameData().guides) expect(budgetIssues(g, catalog)).toEqual([]);
  });

  it('치트시트가 250자를 넘으면 BUDGET', () => {
    const long = structuredClone(guide);
    long.playCards = [...long.playCards, ...long.playCards, ...long.playCards];
    expect([...cheatsheetLines(long).join('\n')].length).toBeGreaterThan(BUDGET.cheatsheet);
    expect(budgetIssues(long, catalog).map((i) => i.rule)).toEqual(['BUDGET']);
  });
});
