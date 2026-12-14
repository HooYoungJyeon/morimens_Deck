import type { DeckGuide } from '@/lib/schema/guide';
import { LIVE_CAPTION, type LiveRecommendation } from '@/lib/schema/output';

/**
 * 가이드 문구 린트 (PRD 6.4 린트 규칙 1~7, 8은 훅만).
 * 위반이 하나라도 있으면 `npm run validate:guides`가 실패한다.
 */

export type LintRule = 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6' | 'R7' | 'R8';

export interface LintIssue {
  rule: LintRule;
  path: string;
  message: string;
}

export const LIMITS = { cue: 20, action: 20, fallback: 20, why: 12, reasonChip: 12, winPlan: 40 };

/** 금지 표현. 순위 표현(PRD F6 "건수만")도 포함한다 */
export const FORBIDDEN_WORDS = [
  '최적',
  '정답',
  '승률',
  '무조건',
  '100%',
  '가장 많이',
  '최다',
  '1위',
];

/** cue에 쓰면 안 되는 계산 불가 표현 */
export const UNCOMPUTABLE_CUE = ['% 저항', '저항 %', 'DPS', '기대값', '확률'];

/**
 * action에 행동이 둘 이상 들어갔다고 보는 연결 표현.
 * 한국어 동사 수를 정확히 세기 어려워, "두 동작을 잇는 말"을 잡는 보수적 규칙이다.
 */
/** 동사 연결 어미(…고 / …며 / …면서) 뒤에 다른 말이 이어지면 행동이 둘이다. 예: "버프 쓰고 딜" */
export const VERB_CHAIN = /[가-힣](고|며|면서)\s+\S/;

export const MULTI_ACTION_MARKERS = [
  '상황에 따라',
  '하고 ',
  '한 뒤',
  '한 후',
  '그리고',
  '그다음',
  ' 및 ',
  ', ',
  '→',
  '+',
  '/',
];

/** 글자 수: 코드 포인트 기준(한글 1자 = 1) */
export function charLength(text: string): number {
  return [...text].length;
}

function checkLength(issues: LintIssue[], path: string, text: string | undefined, max: number) {
  if (text !== undefined && charLength(text) > max) {
    issues.push({
      rule: 'R1',
      path,
      message: `${charLength(text)}자 — ${max}자 이하로 줄이세요: "${text}"`,
    });
  }
}

/** 턴 표기에서 다루는 턴 범위. "7~"처럼 끝이 열리면 end = Infinity */
export function turnRange(turn: number | string): [number, number] {
  if (typeof turn === 'number') return [turn, turn];
  const [a, b] = turn.split('~');
  const start = Number(a);
  if (b === undefined) return [start, start];
  return [start, b === '' ? Number.POSITIVE_INFINITY : Number(b)];
}

/** 객체 안 모든 문자열을 경로와 함께 돈다. 출처(url·title·license)는 남의 글이라 건너뛴다. */
function* walkStrings(value: unknown, path: string): Generator<[string, string]> {
  if (typeof value === 'string') {
    yield [path, value];
  } else if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) yield* walkStrings(value[i], `${path}[${i}]`);
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k === '$meta' || k === 'sources') continue;
      yield* walkStrings(v, path ? `${path}.${k}` : k);
    }
  }
}

/** 린트 7: 파싱 전 원본에서 evidence 누락을 잡는다(스키마 오류보다 읽기 쉬운 메시지). */
export function lintMissingEvidence(raw: unknown): LintIssue[] {
  const issues: LintIssue[] = [];
  if (!raw || typeof raw !== 'object') return issues;
  const guide = raw as Record<string, unknown>;
  const groups: [string, unknown][] = [
    ['playCards', guide.playCards],
    ['crisisCards', guide.crisisCards],
    ['identity', guide.identity],
    ['roleNotes', guide.roleNotes],
    ['gearNotes', guide.gearNotes],
    ['checklist', guide.checklist],
  ];
  for (const [name, list] of groups) {
    if (!Array.isArray(list)) continue;
    list.forEach((item, i) => {
      if (!item || typeof item !== 'object' || !('evidence' in item)) {
        issues.push({
          rule: 'R7',
          path: `${name}[${i}]`,
          message: 'evidence(근거 등급)가 없습니다',
        });
      }
    });
  }
  const deck = guide.deck as Record<string, unknown> | undefined;
  if (deck && typeof deck === 'object' && !('evidence' in deck)) {
    issues.push({ rule: 'R7', path: 'deck', message: 'evidence(근거 등급)가 없습니다' });
  }
  return issues;
}

export function lintGuide(guide: DeckGuide): LintIssue[] {
  const issues: LintIssue[] = [];

  // R1 글자 예산
  guide.playCards.forEach((card, i) => {
    const p = `playCards[${i}]`;
    checkLength(issues, `${p}.cue`, card.cue, LIMITS.cue);
    checkLength(issues, `${p}.action`, card.action, LIMITS.action);
    checkLength(issues, `${p}.fallback`, card.fallback, LIMITS.fallback);
    checkLength(issues, `${p}.why`, card.why, LIMITS.why);
    checkLength(issues, `${p}.avoid`, card.avoid, LIMITS.action);
  });
  guide.crisisCards.forEach((card, i) => {
    const p = `crisisCards[${i}]`;
    checkLength(issues, `${p}.symptom`, card.symptom, LIMITS.cue);
    checkLength(issues, `${p}.action`, card.action, LIMITS.action);
    checkLength(issues, `${p}.recover`, card.recover, LIMITS.fallback);
  });
  checkLength(issues, 'deck.winPlan', guide.deck.winPlan, LIMITS.winPlan);

  // R2 action에 행동 1개
  const actions: [string, string][] = [
    ...guide.playCards.map((c, i): [string, string] => [`playCards[${i}].action`, c.action]),
    ...guide.crisisCards.map((c, i): [string, string] => [`crisisCards[${i}].action`, c.action]),
  ];
  for (const [path, action] of actions) {
    const chain = VERB_CHAIN.exec(action);
    const marker = MULTI_ACTION_MARKERS.find((m) => action.includes(m)) ?? chain?.[0];
    if (marker) {
      issues.push({
        rule: 'R2',
        path,
        message: `행동이 둘 이상이거나 조건문입니다("${marker.trim()}"). 카드를 두 장으로 쪼개세요`,
      });
    }
  }

  // R3 cue는 화면에서 보이는 것만
  const cues: [string, string][] = [
    ...guide.playCards.map((c, i): [string, string] => [`playCards[${i}].cue`, c.cue]),
    ...guide.crisisCards.map((c, i): [string, string] => [`crisisCards[${i}].symptom`, c.symptom]),
  ];
  for (const [path, cue] of cues) {
    const bad = UNCOMPUTABLE_CUE.find((w) => cue.includes(w));
    if (bad)
      issues.push({
        rule: 'R3',
        path,
        message: `계산 불가 표현 "${bad}" — 화면에서 보이는 신호로 바꾸세요`,
      });
  }

  // R4 이유 칩 정확히 3개, 각 12자 이하
  const chips = guide.deck.reasonChips;
  if (chips.length !== 3) {
    issues.push({
      rule: 'R4',
      path: 'deck.reasonChips',
      message: `이유 칩은 정확히 3개여야 합니다(현재 ${chips.length}개)`,
    });
  }
  chips.forEach((chip, i) => {
    if (charLength(chip) > LIMITS.reasonChip) {
      issues.push({
        rule: 'R4',
        path: `deck.reasonChips[${i}]`,
        message: `칩은 ${LIMITS.reasonChip}자 이하: "${chip}"`,
      });
    }
  });

  // R5 금지 문자열
  for (const [path, text] of walkStrings(guide, '')) {
    const bad = FORBIDDEN_WORDS.find((w) => text.includes(w));
    if (bad) issues.push({ rule: 'R5', path, message: `금지 표현 "${bad}"` });
  }

  // R6 오프닝 1~2턴에 카드 필수
  for (const t of [1, 2]) {
    const covered = guide.playCards.some((c) => {
      const [s, e] = turnRange(c.turn);
      return s <= t && t <= e;
    });
    if (!covered)
      issues.push({
        rule: 'R6',
        path: 'playCards',
        message: `${t}턴 카드가 없습니다(오프닝 필수)`,
      });
  }

  return issues;
}

/**
 * 린트 8 훅 (PRD 7.4): 손입력 % 화면 규칙. 실제 강제는 M7 화면에서 한다.
 * 비중 합이 100이 아니거나, 고정 캡션이 없으면 실패.
 */
export function lintLiveRecommendations(
  recs: LiveRecommendation[],
  caption: string | undefined,
): LintIssue[] {
  const issues: LintIssue[] = [];
  const sum = recs.reduce((acc, r) => acc + r.weightPct, 0);
  if (recs.length > 0 && sum !== 100) {
    issues.push({ rule: 'R8', path: 'weightPct', message: `비중 합이 ${sum}입니다(100이어야 함)` });
  }
  if (caption !== LIVE_CAPTION) {
    issues.push({
      rule: 'R8',
      path: 'caption',
      message: `고정 캡션 "${LIVE_CAPTION}"이 필요합니다`,
    });
  }
  return issues;
}
