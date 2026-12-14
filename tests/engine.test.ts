import { describe, expect, it } from 'vitest';
import { gameData, type GameData } from '@/lib/data';
import { FORBIDDEN_WORDS } from '@/lib/guides/lint';
import { comboKey, recommend, SURE_SAMPLE, WEIGHTS } from '@/lib/engine/recommend';
import { fullRoster } from '@/lib/roster';
import type { AggregateSnapshot, Roster } from '@/lib/schema';

const real = gameData();
const NOW = '2026-12-14T00:00:00Z';
const all = fullRoster([...real.awakeners.keys()], NOW);

function only(ids: string[], base: Roster = all): Roster {
  return { ...base, awakeners: base.awakeners.map((a) => ({ ...a, owned: ids.includes(a.id) })) };
}

/** 가상 집계로 바꾼 데이터 (경계 테스트용) */
function withAggregate(
  parties: { members: string[]; count: number }[],
  recordCount?: number,
): GameData {
  const aggregate: AggregateSnapshot = {
    ...real.aggregate,
    buckets: [
      {
        wave: 3,
        grade: '5',
        recordCount: recordCount ?? parties.reduce((a, p) => a + p.count, 0),
        awakeners: [],
        parties,
      },
    ],
  };
  return { ...real, aggregate };
}

const TULU = ['tulu', 'tulu_godking', 'miryam', 'Murphy_Fauxborn'];
const CHAOS = ['24', 'nautila', 'ogier', 'tawil'];

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

describe('추천 엔진', () => {
  it('가중치 합은 1', () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });

  it('전원 보유 + 실제 집계: 1순위 1개, 대안 최대 2개, 칩 3개, 확실', () => {
    const r = recommend(real, all, 'dzone-w3-g5');
    expect(r.top).toBeDefined();
    expect(r.alternatives.length).toBeLessThanOrEqual(2);
    expect(r.top!.candidate.reasonChips).toHaveLength(3);
    expect(r.top!.candidate.confidence).toBe('확실');
    expect(r.top!.factLine).toMatch(
      /^75기 · 3구역 · 5급 · 이 조합으로 [\d,]+회 클리어 기록 \(Info\.kr, \d{4}-\d{2}-\d{2} 기준\)$/,
    );
    expect(r.top!.candidate.sources[0]!.sampleSize).toBeGreaterThan(0);
  });

  it('대안끼리 3인 이상 겹치지 않는다', () => {
    const r = recommend(real, all, 'dzone-w3-g5');
    const decks = [r.top!, ...r.alternatives].map((x) =>
      x.candidate.members.map((m) => m.awakenerId),
    );
    for (let i = 0; i < decks.length; i++) {
      for (let j = i + 1; j < decks.length; j++) {
        expect(decks[i]!.filter((id) => decks[j]!.includes(id)).length).toBeLessThan(3);
      }
    }
  });

  it('같은 입력 100회 → 같은 출력', () => {
    const first = JSON.stringify(recommend(real, all, 'dzone-w2-g4'));
    for (let i = 0; i < 100; i++)
      expect(JSON.stringify(recommend(real, all, 'dzone-w2-g4'))).toBe(first);
  });

  it('출력 어디에도 금지 문구가 없다 (모든 대상)', () => {
    for (const stageId of real.stages.keys()) {
      const text = strings(recommend(real, all, stageId)).join('\n');
      for (const word of FORBIDDEN_WORDS) expect(text).not.toContain(word);
      expect(text).not.toMatch(/\d+(\.\d+)?%/);
    }
  });

  it('score는 내부값이고 scoreParts가 항상 있다', () => {
    const r = recommend(real, all, 'dzone-w3-g5');
    expect(Object.keys(r.top!.candidate.scoreParts).sort()).toEqual(Object.keys(WEIGHTS).sort());
  });

  describe('경계: 가상 집계', () => {
    it('동일 구성 0건 → 실험 + 기록 없음', () => {
      const data = withAggregate([{ members: [...CHAOS].sort(), count: 50 }]);
      const r = recommend(data, only(TULU), 'dzone-w3-g5');
      expect(r.top!.candidate.confidence).toBe('실험');
      expect(r.top!.candidate.reasonChips).toContain('기록 없음');
      expect(r.warning).toBeDefined();
    });

    it('전부 다른 보유 → 골격 덱(실험)으로라도 답한다', () => {
      const data = withAggregate([{ members: [...TULU].sort(), count: 50 }]);
      const r = recommend(data, only(['lily', 'ryker', 'nymphaea', 'doll']), 'dzone-w3-g5');
      expect(r.top).toBeDefined();
      expect(r.top!.candidate.confidence).toBe('실험');
    });

    it('버킷 표본 2건 → 빈도 항 0.5 고정 + 표본 부족', () => {
      const data = withAggregate([{ members: [...TULU].sort(), count: 2 }], 2);
      const r = recommend(data, only(TULU), 'dzone-w3-g5');
      expect(r.top!.candidate.scoreParts.frequency).toBe(0.5);
      expect(r.top!.candidate.reasonChips).toContain('표본 부족');
      expect(r.top!.factLine).toContain('표본 부족');
    });

    it('같은 조합 2건(버킷은 충분) → 주의 + 표본 부족 칩', () => {
      const data = withAggregate([
        { members: [...TULU].sort(), count: 2 },
        { members: [...CHAOS].sort(), count: 500 },
      ]);
      const r = recommend(data, only(TULU), 'dzone-w3-g5');
      expect(r.top!.candidate.confidence).toBe('주의');
      expect(r.top!.candidate.reasonChips).toContain('표본 부족');
    });

    it('보유 3인 + 대체 1인 → 주의 + 대체 칩', () => {
      const data = withAggregate([{ members: [...TULU].sort(), count: 100 }]);
      // 미리암 미보유, 같은 역할(buffer) 보유자로 대체
      const r = recommend(
        data,
        only(['tulu', 'tulu_godking', 'Murphy_Fauxborn', 'ryker']),
        'dzone-w3-g5',
      );
      const top = r.top!;
      expect(top.substitutions).toEqual([{ from: 'miryam', to: 'ryker' }]);
      expect(top.candidate.confidence).toBe('주의');
      expect(top.candidate.reasonChips[0]).toBe('대체 1인');
      expect(top.factLine).toContain('1인 대체 전 원래 조합으로 100회');
    });

    it('투자 floor 미달 1인 → 주의, 2인 이상 → 후보에서 빠짐', () => {
      const raised = new Map(real.awakeners);
      for (const id of ['tulu', 'miryam'])
        raised.set(id, { ...raised.get(id)!, viabilityFloor: 'E2' });
      const data = {
        ...withAggregate([{ members: [...TULU].sort(), count: 100 }]),
        awakeners: raised,
      };
      const one = recommend(
        {
          ...data,
          awakeners: new Map(
            [...raised].map(([k, v]) => [
              k,
              k === 'miryam' ? { ...v, viabilityFloor: 'E0' as const } : v,
            ]),
          ),
        },
        only(TULU),
        'dzone-w3-g5',
      );
      expect(one.top!.belowFloor).toEqual(['tulu']);
      expect(one.top!.candidate.confidence).toBe('주의');
      const two = recommend(data, only([...TULU, 'lily', 'ryker']), 'dzone-w3-g5');
      expect(two.top && comboKey(two.top.candidate.members.map((m) => m.awakenerId))).not.toBe(
        comboKey(TULU),
      );
    });

    it(`같은 조합 ${SURE_SAMPLE}건 이상 + 전원 보유 → 확실`, () => {
      const data = withAggregate([{ members: [...TULU].sort(), count: SURE_SAMPLE }]);
      expect(recommend(data, only(TULU), 'dzone-w3-g5').top!.candidate.confidence).toBe('확실');
    });
  });

  describe('보유가 좁을 때', () => {
    it('4명 미만이면 답 대신 이유를 준다', () => {
      const r = recommend(real, only(['tulu', 'miryam', 'nautila']), 'dzone-w3-g5');
      expect(r.top).toBeUndefined();
      expect(r.emptyReason).toContain('3명');
    });

    it('4인 중 2인만 보유하면 집계 조합은 못 쓰고 실험 덱이 나온다', () => {
      const r = recommend(real, only(['tulu', 'miryam', 'lily', 'ryker']), 'dzone-w3-g5');
      expect(r.top).toBeDefined();
      expect(r.ownedCount).toBe(4);
    });
  });

  it('스토리 보스: 이 대상 기록이 없으므로 확실이 나오지 않고, 가이드 덱은 링크가 붙는다', () => {
    const r = recommend(real, all, 'story-6-16');
    const all3 = [r.top!, ...r.alternatives];
    expect(all3.every((x) => x.candidate.confidence === '실험')).toBe(true);
    expect(all3.some((x) => x.guideId === 'mountain-parasite-tulu')).toBe(true);
  });
});

describe('exclusiveGroup 동시 보유 (이슈 #10)', () => {
  const RAMONAS = ['ramona', 'ramona_timeworn'];
  const conflict = (r: ReturnType<typeof recommend>) =>
    [r.top, ...r.alternatives]
      .filter((x) => x !== undefined)
      .some((x) => RAMONAS.every((id) => x.candidate.members.some((m) => m.awakenerId === id)));

  it('4명 보유인데 둘이 동시 편성 불가면 빈 화면 대신 이유를 낸다 (37개 대상 전부)', () => {
    for (const stageId of real.stages.keys()) {
      const r = recommend(real, only([...RAMONAS, 'lily', 'ryker']), stageId);
      expect(r.top, stageId).toBeUndefined();
      expect(r.emptyReason, stageId).toContain('동시에 편성할 수 없는');
      expect(r.emptyReason, stageId).toContain('회귀 · 라모나');
    }
  });

  it('5명 보유면 모든 대상에서 추천이 나오고, 두 라모나가 같은 덱에 들어가지 않는다', () => {
    for (const stageId of real.stages.keys()) {
      const r = recommend(real, only([...RAMONAS, 'lily', 'ryker', 'tulu']), stageId);
      expect(r.top || r.emptyReason, stageId).toBeTruthy();
      if (real.stages.get(stageId)!.rules.length === 0) expect(r.top, stageId).toBeDefined();
      expect(conflict(r), stageId).toBe(false);
    }
    const r = recommend(real, only([...RAMONAS, 'lily', 'ryker', 'tulu']), 'dzone-w3-g5');
    expect(r.top).toBeDefined();
  });

  it('전체 보유에서도 두 라모나가 같은 덱에 들어가지 않는다', () => {
    for (const stageId of real.stages.keys())
      expect(conflict(recommend(real, all, stageId))).toBe(false);
  });

  it('후보가 전부 걸러지는 합성 케이스에서도 emptyReason이 비지 않는다', () => {
    // 깨달음 하한을 AA로 올린 가상 데이터 + E0 보유 4명 → 모든 덱이 하한 미달 2명 이상으로 탈락
    const ids = ['tulu', 'miryam', 'lily', 'ryker'];
    const awakeners = new Map(real.awakeners);
    for (const id of ids) awakeners.set(id, { ...awakeners.get(id)!, viabilityFloor: 'AA' });
    const data: GameData = { ...real, awakeners };
    const roster = only(ids);
    roster.awakeners = roster.awakeners.map((a) => (a.owned ? { ...a, enlighten: 'E0' } : a));
    const r = recommend(data, roster, 'dzone-w3-g5');
    expect(r.top).toBeUndefined();
    expect(r.emptyReason).toContain('걸러졌습니다');
  });
});

describe('가이드 덱 연결·우선 노출 (이슈 #11)', () => {
  const memberWheels = (r: ReturnType<typeof recommend>['top'], id: string) =>
    r!.candidate.members.find((m) => m.awakenerId === id)!.wheelIds;
  const guide = (id: string) => real.guides.find((g) => g.id === id)!;

  it.each(['story-6-16', 'story-h6-10'])(
    '%s: 이 대상의 큐레이션 가이드 덱이 1순위, 다른 가이드가 다음',
    (stageId) => {
      const r = recommend(real, all, stageId);
      expect(r.top!.guideId).toBe('mountain-parasite-tulu');
      expect(r.alternatives[0]!.guideId).toBe('mountain-parasite-24');
    },
  );

  it('같은 대상 가이드가 여럿이면 가이드끼리는 점수 순', () => {
    const r = recommend(real, all, 'story-6-16');
    expect(r.top!.candidate.score).toBeGreaterThanOrEqual(r.alternatives[0]!.candidate.score);
  });

  it('융재금구에서 가이드와 같은 4인 조합이면 guideId와 가이드 명륜·계약이 붙는다', () => {
    const tulu = guide('mountain-parasite-tulu');
    for (const stageId of ['dzone-w1-g1', 'dzone-w3-g5']) {
      const r = recommend(real, all, stageId);
      expect(r.top!.guideId, stageId).toBe('mountain-parasite-tulu');
      for (const m of tulu.deck.members) {
        expect(memberWheels(r.top, m.awakenerId)).toEqual(m.wheelIds);
        const got = r.top!.candidate.members.find((x) => x.awakenerId === m.awakenerId)!;
        expect(got.covenantSetId).toBe(m.covenantSetId);
      }
      expect(r.top!.candidate.confidence).not.toBe('실험');
    }
  });

  it('dzone-w3-g5: 「24」 조합도 가이드 링크가 붙는다', () => {
    const r = recommend(real, all, 'dzone-w3-g5');
    const key = comboKey(guide('mountain-parasite-24').deck.members.map((m) => m.awakenerId));
    const hit = r.alternatives.find(
      (x) => comboKey(x.candidate.members.map((m) => m.awakenerId)) === key,
    );
    expect(hit?.guideId).toBe('mountain-parasite-24');
  });
});
