/** 턴 표기: 1 → "1턴", "4~6" → "4턴~6턴", "7~" → "7턴~" */
export function turnLabel(turn: number | string): string {
  const [start, end] = String(turn).split('~');
  if (end === undefined) return `${start}턴`;
  return end === '' ? `${start}턴~` : `${start}턴~${end}턴`;
}

interface CheatsheetInput {
  playCards: { turn: number | string; cue: string; action: string; avoid?: string }[];
}

/** 치트시트(PRD 8.3): 카드마다 한 줄 + 금지 한 줄. 복사해서 공유할 수 있는 평문 */
export function cheatsheetLines(guide: CheatsheetInput): string[] {
  const lines = guide.playCards.map((c) => `${turnLabel(c.turn)}  ${c.cue} → ${c.action}`);
  const avoids = [...new Set(guide.playCards.flatMap((c) => (c.avoid ? [c.avoid] : [])))];
  if (avoids.length > 0) lines.push(`금지: ${avoids.join(' · ')}`);
  return lines;
}

/** 글자 예산(PRD 9.1) */
export const BUDGET = { answer: 120, cheatsheet: 250 } as const;

/** ① 3초 계층에 보이는 글자: 4인 이름 + 승리 플랜 + 확신도 + 이유 칩 */
export function answerText(
  memberNames: string[],
  deck: { winPlan: string; confidence: string; reasonChips: string[] },
): string {
  return [memberNames.join(' · '), deck.winPlan, deck.confidence, ...deck.reasonChips].join(' ');
}
