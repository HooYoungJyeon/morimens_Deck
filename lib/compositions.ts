/**
 * 융재금구 통계 요약·파티 조합 계산 (이슈 #14 §3·§7). 순수 함수, 결정론.
 * 빌드 스크립트(top.json 생성)와 화면(구역 필터)이 같은 함수를 쓴다.
 */
import type { GameData } from '@/lib/data';
import { comboKey, winPlanFor } from '@/lib/engine/recommend';
import type {
  AggregateBucket,
  AggregateSnapshot,
  Composition,
  CompositionFile,
  DeckGuide,
  Realm,
} from '@/lib/schema';

export const TOP_N = 15;
export const USAGE_ROWS = 20;

/** 구역 필터: 없으면 전체 */
export interface Scope {
  wave?: number;
}

export function bucketsIn(aggregate: AggregateSnapshot, scope: Scope = {}): AggregateBucket[] {
  return aggregate.buckets.filter((b) => scope.wave === undefined || b.wave === scope.wave);
}

export function compositionId(members: string[]): string {
  return [...members]
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
    .join('-')
    .toLowerCase()
    .replace(/_/g, '-');
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * 전체 조합을 점유율 순으로. 정렬: sharePct 내림 → bucketsCovered 내림 → key.
 * sharePct는 반올림 전 값으로 정렬한다.
 */
export function buildCompositions(
  data: Pick<GameData, 'aggregate' | 'awakeners' | 'guides'>,
  scope: Scope = {},
  limit = Infinity,
): Composition[] {
  const buckets = bucketsIn(data.aggregate, scope);
  const acc = new Map<
    string,
    { members: string[]; share: number; clears: number; buckets: Composition['buckets'] }
  >();
  for (const b of buckets) {
    for (const p of b.parties) {
      const key = comboKey(p.members);
      const row = acc.get(key) ?? {
        members: [...p.members].sort(),
        share: 0,
        clears: 0,
        buckets: [],
      };
      row.share += b.recordCount > 0 ? p.count / b.recordCount : 0;
      row.clears += p.count;
      row.buckets.push({
        wave: b.wave,
        grade: b.grade,
        clears: p.count,
        bucketClears: b.recordCount,
      });
      acc.set(key, row);
    }
  }
  const guideByKey = guideKeys(data.guides);
  return [...acc.entries()]
    .sort(
      ([ka, a], [kb, b]) =>
        b.share - a.share || b.buckets.length - a.buckets.length || ka.localeCompare(kb),
    )
    .slice(0, limit)
    .map(([key, row], i) => {
      const guide = guideByKey.get(key);
      return {
        id: compositionId(row.members),
        rank: i + 1,
        key,
        members: row.members,
        clears: row.clears,
        sharePct: round2((row.share / buckets.length) * 100),
        bucketsCovered: row.buckets.length,
        bucketTotal: buckets.length,
        buckets: row.buckets,
        planLine:
          guide?.deck.winPlan ??
          winPlanFor(
            row.members.map((id) => data.awakeners.get(id)).filter((a) => a !== undefined),
          ),
        guideId: guide?.id ?? null,
      };
    });
}

export function guideKeys(guides: DeckGuide[]): Map<string, DeckGuide> {
  const map = new Map<string, DeckGuide>();
  for (const g of guides) {
    const k = comboKey(g.deck.members.map((m) => m.awakenerId));
    if (!map.has(k)) map.set(k, g);
  }
  return map;
}

/** 버킷마다 상위 조합 목록이 덮는 클리어 비율의 평균(%) */
export function coveragePct(aggregate: AggregateSnapshot, scope: Scope = {}): number {
  const buckets = bucketsIn(aggregate, scope);
  if (buckets.length === 0) return 0;
  const sum = buckets.reduce(
    (acc, b) =>
      acc + (b.recordCount > 0 ? b.parties.reduce((n, p) => n + p.count, 0) / b.recordCount : 0),
    0,
  );
  return Math.round((sum / buckets.length) * 1000) / 10;
}

export interface AwakenerUsage {
  id: string;
  /** 버킷별 (사용 건수 / 버킷 클리어)의 평균 × 100. 4인 편성이라 전체 합은 400% */
  usagePct: number;
  clears: number;
  bucketsCovered: number;
  bucketTotal: number;
}

/** 캐릭터 사용률 — 새 파일 없이 같은 스냅샷의 buckets[].awakeners로 계산 (§7.1) */
export function awakenersUsage(aggregate: AggregateSnapshot, scope: Scope = {}): AwakenerUsage[] {
  const buckets = bucketsIn(aggregate, scope);
  const acc = new Map<string, { share: number; clears: number; covered: number }>();
  for (const b of buckets) {
    for (const a of b.awakeners) {
      const row = acc.get(a.id) ?? { share: 0, clears: 0, covered: 0 };
      row.share += b.recordCount > 0 ? a.count / b.recordCount : 0;
      row.clears += a.count;
      row.covered += 1;
      acc.set(a.id, row);
    }
  }
  return [...acc.entries()]
    .sort(([ia, a], [ib, b]) => b.share - a.share || b.clears - a.clears || ia.localeCompare(ib))
    .map(([id, row]) => ({
      id,
      usagePct: Math.round((row.share / buckets.length) * 1000) / 10,
      clears: row.clears,
      bucketsCovered: row.covered,
      bucketTotal: buckets.length,
    }));
}

/** 고정 캡션 (§3.3-3). 덮는 비율은 데이터에서 다시 계산한다 */
export function fixedCaption(coverage: number): string {
  return `상위 100위 밖 조합은 집계에 없음 · 상위 100개가 버킷 클리어의 평균 ${coverage.toFixed(1)}%를 덮음 · 클리어 기록만 있음`;
}

export function compositionFile(
  data: Pick<GameData, 'aggregate' | 'awakeners' | 'guides'>,
): CompositionFile {
  const { aggregate } = data;
  return {
    $meta: {
      source: aggregate.$meta.source,
      license: 'CC BY-NC-SA 4.0',
      retrievedAt: aggregate.$meta.retrievedAt,
      transformNote:
        '버킷(구역×급)별 상위 100개 4인 조합을 정규화해 합산하고 점유율을 버킷 평균으로 계산(변경됨). 상위 100위 밖 조합은 원본에 없다. 클리어 기록이며 실패는 없다.',
    },
    window: {
      season: aggregate.period,
      since: aggregate.since,
      until: aggregate.until,
      clears: aggregate.recordCount,
      buckets: aggregate.buckets.length,
    },
    coveragePct: coveragePct(aggregate),
    items: buildCompositions(data, {}, TOP_N),
  };
}

export const REALM_LABEL: Record<Realm, string> = {
  CHAOS: '혼돈',
  AEQUOR: '심해',
  CARO: '혈육',
  ULTRA: '초차원',
};

/** 한국어 % 표기 (소수 둘째 자리 고정) */
export function pct(n: number, digits = 2): string {
  return `${n.toFixed(digits)}%`;
}
