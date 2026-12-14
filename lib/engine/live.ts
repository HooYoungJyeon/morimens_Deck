/**
 * 실시간 손입력 % 스코어링 (PRD 7.4.1, M7의 토대). 순수 함수, 결정론.
 *
 * 카드마다 규칙 점수 s_i ∈ [0,1]을 계산하고 w_i = s_i / Σ s_j 를 정수 %(합 100)로 바꾼다.
 * %는 승률도 성공 확률도 아니다. 화면은 항상 LIVE_CAPTION과 함께 보여준다.
 * 입력 상태(LiveTurnState)는 저장하지 않는다.
 */
import type { GameData } from '@/lib/data';
import type { Card, CardTag, LiveRecommendation, LiveTurnState } from '@/lib/schema';

/** 규칙 가중치. 바꾸면 tests/live.test.ts의 고정 기대값도 바꾼다 */
export const LIVE_RULES = {
  base: 0.2,
  threatShield: 0.4,
  openingSetup: 0.3,
  finisher: 0.3,
  pierceBonus: 0.1,
  energyFit: 0.1,
  enemyPassiveAttack: 0.25,
  avoidPenalty: 0.6,
  cannotPlay: 0.02,
  floor: 0.01,
} as const;

/** 손입력으로 받는 스택 키(화면에서 보이는 숫자) */
export const LIVE_STACKS = {
  /** 「극통 광란」 보스 열광 스택. 10에서 카드를 쓰면 보스가 즉시 행동 */
  bossFrenzy: 'boss_frenzy',
  /** 보스 서리 방패 있음(1) / 없음(0). 있는 동안 능동 피해마다 내 손패에 둔화 */
  bossShield: 'boss_shield',
} as const;

const SETUP_TAGS: CardTag[] = ['buff', 'madness', 'energy', 'draw'];

interface Scored {
  card: Card;
  score: number;
  chips: string[];
  avoid?: string;
}

function has(card: Card, tag: CardTag): boolean {
  return card.tags.includes(tag);
}

function scoreCard(card: Card, state: LiveTurnState): Scored {
  const R = LIVE_RULES;
  const chips: string[] = [];
  let avoid: string | undefined;
  let s = R.base;

  const attacking = state.enemyIntent === 'ATTACK' || state.enemyIntent === 'ATTACK_MULTI';
  if (attacking && has(card, 'shield')) {
    s += R.threatShield;
    chips.push('적 공격 대비');
  }
  if (!attacking && state.enemyIntent !== 'UNKNOWN' && has(card, 'attack')) {
    s += R.enemyPassiveAttack;
    chips.push('공격 기회');
  }
  if (state.turn <= 2 && SETUP_TAGS.some((t) => has(card, t))) {
    s += R.openingSetup;
    chips.push('초반 세팅');
  }
  if (state.bossHpBand === 'LE50' && has(card, 'attack')) {
    s += R.finisher;
    chips.push('HP 50% 이하');
    if (has(card, 'pierce')) s += R.pierceBonus;
  }

  if (card.kind !== 'burst' && typeof card.cost === 'number') {
    if (card.cost > state.energy) {
      return { card, score: R.cannotPlay, chips: ['산출력 부족'], avoid: '산출력 부족' };
    }
    if (card.cost > 0 && card.cost === state.energy) s += R.energyFit;
  }

  const frenzy = state.stacks?.[LIVE_STACKS.bossFrenzy] ?? 0;
  if (frenzy >= 9 && has(card, 'attack')) {
    s -= R.avoidPenalty;
    avoid = '열광 10스택: 보스 즉시 행동';
  }
  const shield = state.stacks?.[LIVE_STACKS.bossShield] ?? 0;
  if (shield > 0 && has(card, 'multi_hit')) {
    s -= R.avoidPenalty;
    avoid = '방패에 다단 히트: 둔화';
  }
  if (frenzy >= 9 && has(card, 'shield')) {
    s += R.threatShield;
    chips.push('즉시 행동 대비');
  }

  return {
    card,
    score: Math.max(R.floor, Math.min(1, s)),
    chips: [...new Set(chips)].slice(0, 3),
    avoid,
  };
}

/** 최대 나머지 방식으로 정수 %(합 100). 동점은 카드 순서(입력 순) → id 순 */
export function toPercents(scores: number[]): number[] {
  const total = scores.reduce((a, b) => a + b, 0);
  if (scores.length === 0) return [];
  const raw = scores.map((s) => (total > 0 ? (s / total) * 100 : 100 / scores.length));
  const floor = raw.map(Math.floor);
  let left = 100 - floor.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floor[i]! += 1;
    left--;
  }
  return floor;
}

export function scoreLiveTurn(
  data: Pick<GameData, 'cards'>,
  state: LiveTurnState,
): LiveRecommendation[] {
  const unique = [...new Set(state.handCardIds)];
  const scored = unique.map((id) => {
    const card = data.cards.get(id);
    if (!card) throw new Error(`알 수 없는 카드: ${id}`);
    return scoreCard(card, state);
  });
  const pct = toPercents(scored.map((x) => x.score));
  return scored
    .map((x, i) => ({ x, pct: pct[i]! }))
    .sort(
      (a, b) => b.pct - a.pct || b.x.score - a.x.score || a.x.card.id.localeCompare(b.x.card.id),
    )
    .map(({ x, pct: weightPct }, i) => ({
      cardId: x.card.id,
      weightPct,
      rank: i + 1,
      reasonChips: x.chips,
      ...(x.avoid ? { avoid: x.avoid } : {}),
      evidence: 'theory' as const,
    }));
}
