import { describe, expect, it } from 'vitest';
import { turnLabel } from '@/lib/guides/format';
import { refIssues, validateAll } from '@/lib/guides/load';
import {
  charLength,
  lintGuide,
  lintLiveRecommendations,
  lintMissingEvidence,
  turnRange,
} from '@/lib/guides/lint';
import { LIVE_CAPTION, RosterSchema, toStageContext, type DeckGuide } from '@/lib/schema';

const { reports, guides, catalog } = validateAll();
const base = guides.find((g) => g.id === 'mountain-parasite-tulu')!;

function mutate(fn: (g: DeckGuide) => void): DeckGuide {
  const copy = structuredClone(base);
  fn(copy);
  return copy;
}

function rules(g: DeckGuide) {
  return lintGuide(g).map((i) => i.rule);
}

describe('수직 슬라이스 데이터', () => {
  it('모든 파일이 스키마·참조·린트를 통과한다', () => {
    const failed = reports.filter((r) => r.issues.length > 0);
    expect(failed).toEqual([]);
  });

  it('보스 1종 × 덱 2개, 덱마다 카드 5장(오프닝 3 + 정점 1 + 마무리 1)', () => {
    expect(catalog.monsters.size).toBe(1);
    expect(guides).toHaveLength(2);
    for (const g of guides) {
      expect(g.playCards.map((c) => c.phase)).toEqual([
        'opening',
        'opening',
        'opening',
        'peak',
        'closing',
      ]);
      expect(g.crisisCards.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('StageContext는 Stage에서 파생된다', () => {
    const ctx = toStageContext(catalog.stages.get('story-6-16')!);
    expect(ctx.monsterIds).toEqual(['mountain-parasite']);
    expect(ctx.bannedRuleKeys).toEqual([]);
  });
});

describe('린트 7종', () => {
  it('기준 가이드는 위반 0', () => {
    expect(lintGuide(base)).toEqual([]);
  });

  it('R1 글자 예산: cue 20자, why 12자', () => {
    expect(rules(mutate((g) => (g.playCards[0]!.cue = '가'.repeat(21))))).toContain('R1');
    expect(rules(mutate((g) => (g.playCards[0]!.why = '가'.repeat(13))))).toContain('R1');
    expect(rules(mutate((g) => (g.playCards[0]!.cue = '가'.repeat(20))))).not.toContain('R1');
  });

  it('R2 action에 두 행동·조건문 금지', () => {
    expect(rules(mutate((g) => (g.playCards[0]!.action = '버프 쓰고 그리고 딜')))).toContain('R2');
    expect(rules(mutate((g) => (g.playCards[0]!.action = '상황에 따라 딜')))).toContain('R2');
    expect(rules(mutate((g) => (g.playCards[0]!.action = '방어막 쓰고 딜')))).toContain('R2');
    expect(
      rules(mutate((g) => (g.playCards[0]!.action = '노틸라 고열구역 출입금지'))),
    ).not.toContain('R2');
  });

  it('R3 cue에 계산 불가 표현 금지', () => {
    expect(rules(mutate((g) => (g.playCards[0]!.cue = '적 30% 저항 이하')))).toContain('R3');
    expect(rules(mutate((g) => (g.playCards[0]!.cue = 'DPS 부족')))).toContain('R3');
  });

  it('R4 이유 칩 정확히 3개', () => {
    expect(rules(mutate((g) => g.deck.reasonChips.pop()))).toContain('R4');
    expect(rules(mutate((g) => g.deck.reasonChips.push('하나 더')))).toContain('R4');
  });

  it('R5 금지 문자열은 어디에 있어도 잡는다', () => {
    for (const word of ['최적', '정답', '승률', '무조건', '100%']) {
      expect(rules(mutate((g) => (g.identity[0]!.text = `이 덱이 ${word}`)))).toContain('R5');
    }
  });

  it('R5 순위 표현도 금지', () => {
    for (const word of ['가장 많이', '최다', '1위']) {
      expect(rules(mutate((g) => (g.identity[2]!.text = `${word} 관측된 조합`)))).toContain('R5');
    }
  });

  it('R6 오프닝 1~2턴 카드 필수', () => {
    expect(rules(mutate((g) => (g.playCards = g.playCards.filter((c) => c.turn !== 2))))).toContain(
      'R6',
    );
    expect(turnRange('7~')).toEqual([7, Number.POSITIVE_INFINITY]);
  });

  it('R7 evidence 누락', () => {
    const raw = structuredClone(base) as unknown as { playCards: Record<string, unknown>[] };
    delete raw.playCards[0]!.evidence;
    expect(lintMissingEvidence(raw).map((i) => i.rule)).toEqual(['R7']);
  });

  it('R8 훅: % 합 100과 고정 캡션', () => {
    const recs = [
      {
        cardId: 'a',
        weightPct: 60,
        rank: 1 as const,
        reasonChips: [],
        evidence: 'theory' as const,
      },
      {
        cardId: 'b',
        weightPct: 40,
        rank: 2 as const,
        reasonChips: [],
        evidence: 'theory' as const,
      },
    ];
    expect(lintLiveRecommendations(recs, LIVE_CAPTION)).toEqual([]);
    expect(lintLiveRecommendations(recs.slice(0, 1), LIVE_CAPTION).map((i) => i.rule)).toEqual([
      'R8',
    ]);
    expect(lintLiveRecommendations(recs, undefined).map((i) => i.rule)).toEqual(['R8']);
  });

  it('글자 수는 코드 포인트 기준', () => {
    expect(charLength('「24」 광기 폭발')).toBe(10);
  });
});

describe('참조 검사', () => {
  it('roleNotes는 덱 멤버마다 정확히 1개 (중복·누락 금지)', () => {
    const dup = mutate((g) => (g.roleNotes[3] = { ...g.roleNotes[0]! }));
    const messages = refIssues(dup, catalog).map((i) => i.message);
    expect(messages.some((m) => m.includes('두 번'))).toBe(true);
    expect(messages.some((m) => m.includes('역할 설명이 없습니다'))).toBe(true);
    expect(refIssues(base, catalog)).toEqual([]);
  });
});

describe('턴 표기', () => {
  it('turnLabel', () => {
    expect(turnLabel(1)).toBe('1턴');
    expect(turnLabel('4~6')).toBe('4턴~6턴');
    expect(turnLabel('7~')).toBe('7턴~');
  });
});

describe('로컬 데이터 스키마', () => {
  it('Roster는 schemaVersion 2만 받는다', () => {
    const roster = {
      schemaVersion: 2,
      updatedAt: '2026-12-14T00:00:00Z',
      awakeners: [{ id: 'tulu', owned: true, enlighten: 'E0' }],
      wheels: [],
      covenants: [],
      posses: [],
    };
    expect(RosterSchema.safeParse(roster).success).toBe(true);
    expect(RosterSchema.safeParse({ ...roster, schemaVersion: 1 }).success).toBe(false);
  });
});
