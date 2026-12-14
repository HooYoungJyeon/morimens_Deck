/**
 * 내 캐릭터 → 통용 조합 매칭 (이슈 #14 §6). 순수 함수, 결정론.
 *
 * 슬롯 배치(A)와 보유 필터(B)가 같은 계산을 쓴다.
 * - 배치된 id ⊆ 조합 멤버만 남긴다(`exact`면 4인이 정확히 같아야 한다)
 * - 로스터가 저장돼 있고 `ownedOnly`면: 4/4 보유 = exact, 3/4 = 같은 역할 1인 대체(substituted), 2/4 이하 = 그 외
 * - 로스터 미저장이면 보유 필터를 끈다. 전원 보유를 "내 보유"로 부르지 않는다(D7)
 */
import type { GameData } from '@/lib/data';
import { enlightenAtLeast, ownedMap } from '@/lib/roster';
import type { Composition, Roster } from '@/lib/schema';
import { hasExclusiveConflict, pickSubstitute } from './recommend';

export type MatchTier = 'exact' | 'substituted' | 'other' | 'unfiltered';

export interface MatchRow {
  comp: Composition;
  tier: MatchTier;
  /** 보유 인원 (보유 필터를 켰을 때만) */
  ownedCount?: number;
  /** 원래 → 대체 (substituted만) */
  substitution?: { from: string; to: string };
  /** 깨달음 하한 미달 (1명이면 감점 표시) */
  belowFloor: string[];
  /** 근거 라벨: 대체 덱은 원 조합의 점유율을 쓴다 */
  basis: '이 조합' | '원 조합';
}

export interface MatchOptions {
  /** 슬롯에 놓인 각성체 (0~4명) */
  placed?: string[];
  /** 배치 4명과 정확히 같은 조합만 */
  exact?: boolean;
  /** 저장된 로스터로 3계층 분류 */
  ownedOnly?: boolean;
  /** 로스터가 저장돼 있는가 (useRoster().saved) */
  rosterSaved?: boolean;
  /** 점유율 하한(%) */
  minSharePct?: number;
}

export interface MatchResult {
  rows: MatchRow[];
  /** 보유 필터가 실제로 적용됐는가 */
  rosterApplied: boolean;
  /** 로스터 미저장일 때 화면이 보여줄 안내 */
  cta?: string;
}

export const ROSTER_CTA = '로스터를 입력하면 내가 쓸 수 있는 조합만 남깁니다';

const TIER_ORDER: Record<MatchTier, number> = { exact: 0, substituted: 1, unfiltered: 1, other: 2 };

export function matchCompositions(
  data: GameData,
  roster: Roster | null,
  compositions: Composition[],
  opts: MatchOptions = {},
): MatchResult {
  const placed = [...new Set(opts.placed ?? [])];
  const rosterApplied = Boolean(opts.ownedOnly && opts.rosterSaved && roster);
  const owned = roster && rosterApplied ? ownedMap(roster) : undefined;
  const usable = owned
    ? new Map(
        [...owned].filter(([id, e]) => {
          const a = data.awakeners.get(id);
          return a !== undefined && enlightenAtLeast(e, a.viabilityFloor);
        }),
      )
    : undefined;
  const individual = new Map<string, number>();
  for (const b of data.aggregate.buckets)
    for (const a of b.awakeners) individual.set(a.id, (individual.get(a.id) ?? 0) + a.count);

  const rows: MatchRow[] = [];
  for (const comp of compositions) {
    if (!placed.every((id) => comp.members.includes(id))) continue;
    if (opts.exact && (placed.length !== 4 || comp.members.length !== placed.length)) continue;
    if (opts.minSharePct !== undefined && comp.sharePct < opts.minSharePct) continue;
    if (hasExclusiveConflict(data, comp.members)) continue;

    if (!owned || !usable) {
      rows.push({ comp, tier: 'unfiltered', belowFloor: [], basis: '이 조합' });
      continue;
    }
    const have = comp.members.filter((id) => owned.has(id));
    const belowFloor = have.filter((id) => !usable.has(id));
    if (belowFloor.length > 1) {
      rows.push({ comp, tier: 'other', ownedCount: have.length, belowFloor, basis: '이 조합' });
      continue;
    }
    if (have.length === 4) {
      rows.push({ comp, tier: 'exact', ownedCount: 4, belowFloor, basis: '이 조합' });
      continue;
    }
    if (have.length === 3) {
      const from = comp.members.find((id) => !owned.has(id))!;
      const to = pickSubstitute(data, comp.members, from, [...usable.keys()], individual, true);
      if (to) {
        rows.push({
          comp,
          tier: 'substituted',
          ownedCount: 3,
          substitution: { from, to },
          belowFloor,
          basis: '원 조합',
        });
        continue;
      }
    }
    rows.push({ comp, tier: 'other', ownedCount: have.length, belowFloor, basis: '이 조합' });
  }

  rows.sort(
    (a, b) =>
      TIER_ORDER[a.tier] - TIER_ORDER[b.tier] ||
      b.comp.sharePct - a.comp.sharePct ||
      b.comp.bucketsCovered - a.comp.bucketsCovered ||
      a.comp.id.localeCompare(b.comp.id),
  );
  return {
    rows,
    rosterApplied,
    ...(opts.ownedOnly && !rosterApplied ? { cta: ROSTER_CTA } : {}),
    ...(!opts.ownedOnly && !opts.rosterSaved ? { cta: ROSTER_CTA } : {}),
  };
}

export const TIER_LABEL: Record<MatchTier, string> = {
  exact: '4인 그대로',
  substituted: '1자리 교체',
  other: '그 외',
  unfiltered: '',
};
