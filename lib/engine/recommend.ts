/**
 * 덱 추천 엔진 (PRD 7.1~7.3, 이슈 #3). 순수 함수, 결정론.
 *
 * Roster + 대상 ─ 하드 필터 ─ 후보 생성 ─ 점수화 ─ 정렬·중복 제거 ─ 1순위 + 대안 2
 *
 * 출력 문구는 사실만 쓴다: 건수·기간·출처. 승률·최적 같은 표현은 만들지 않는다.
 */
import type { GameData } from '@/lib/data';
import { enlightenAtLeast, ownedMap } from '@/lib/roster';
import type {
  AggregateBucket,
  Awakener,
  Confidence,
  CounterTag,
  DeckCandidate,
  Evidence,
  Roster,
  RoleTag,
  SourceRef,
  Stage,
} from '@/lib/schema';

export const WEIGHTS = {
  frequency: 0.35,
  roleSynergy: 0.3,
  investment: 0.2,
  counter: 0.15,
} as const;
/** 이 미만이면 빈도 항을 0.5(중립)로 고정하고 "표본 부족"으로 표시 */
export const MIN_SAMPLE = 3;
/** 확신도 `확실`에 필요한 같은 조합 건수 */
export const SURE_SAMPLE = 10;
const TOP_COMBOS = 40;

export type ScorePart = keyof typeof WEIGHTS;

export interface Recommendation {
  candidate: DeckCandidate;
  /** 같은 4인 조합의 대상 버킷 건수 (없으면 0) */
  comboCount: number;
  /** 대체된 자리: 원래 → 대체 */
  substitutions: { from: string; to: string }[];
  belowFloor: string[];
  /** 사실 한 줄 (예: 75기 · 3구역 · 5급 · 이 조합으로 812회 클리어 기록 (Info.kr, 2026-12-13 기준)) */
  factLine: string;
  /** 큐레이션 가이드가 있으면 그 id */
  guideId?: string;
}

export interface RecommendResult {
  stage: Stage;
  top?: Recommendation;
  alternatives: Recommendation[];
  /** 1순위가 주의/실험일 때 한 줄 경고 */
  warning?: string;
  /** 결과가 없을 때 이유 */
  emptyReason?: string;
  ownedCount: number;
}

interface Draft {
  members: string[];
  origin: 'aggregate' | 'guide' | 'skeleton';
  substitutions: { from: string; to: string }[];
  guideId?: string;
  /** 대체 전 원래 조합 (대체가 있을 때만) */
  originKey?: string;
}

const SURVIVAL: RoleTag[] = ['tank', 'healer'];
const SUPPORT: RoleTag[] = ['buffer', 'debuffer', 'madness_battery', 'utility'];
const DPS: RoleTag[] = ['main_dps', 'sub_dps'];

/** 시너지로 묶이는 태그(같은 태그를 가진 두 명이 있으면 엣지 1개) */
const PAIR_TAGS = new Set([
  'poison',
  'bleed',
  'counter',
  'crit',
  'strength',
  'sacrifice',
  'corrosion',
  'embryo',
  'scarlet_furnace',
  'tentacle',
  'silver_key',
  'pursuit',
]);

const ROLE_COUNTER: Partial<Record<RoleTag, CounterTag[]>> = {
  tank: ['shield'],
  healer: ['sustain'],
  main_dps: ['burst', 'single_target'],
  sub_dps: ['aoe'],
  debuffer: ['control'],
};
const SYNERGY_COUNTER: Record<string, CounterTag> = {
  cleanse: 'cleanse',
  heal: 'sustain',
  control: 'control',
  debuff_immune: 'debuff_immune',
  guard: 'shield',
};

export function comboKey(members: string[]): string {
  return [...members].sort().join('|');
}

/** 같은 exclusiveGroup(예: 라모나·회귀 라모나)이 둘 이상이면 true */
export function hasExclusiveConflict(data: GameData, ids: string[]): boolean {
  const groups = ids.map((id) => data.awakeners.get(id)?.exclusiveGroup).filter(Boolean);
  return new Set(groups).size < groups.length;
}

function bucketFor(data: GameData, stage: Stage): AggregateBucket | undefined {
  if (stage.kind !== 'DZONE') return undefined;
  return data.aggregate.buckets.find((b) => b.wave === stage.wave && b.grade === stage.grade);
}

/** STORY 등 버킷이 없는 대상은 시즌 전체 합산을 참고로만 쓴다(이 대상의 기록 아님) */
function seasonTotals(data: GameData): Map<string, number> {
  const totals = new Map<string, number>();
  for (const b of data.aggregate.buckets) {
    for (const p of b.parties)
      totals.set(comboKey(p.members), (totals.get(comboKey(p.members)) ?? 0) + p.count);
  }
  return totals;
}

function stageAllows(stage: Stage, a: Awakener): boolean {
  for (const rule of stage.rules) {
    for (const tag of rule.tags) {
      const [kind, value] = tag.split(':');
      if (kind === 'require_realm' && a.realm !== value) return false;
      if (kind === 'ban_awakener' && a.id === value) return false;
    }
  }
  return true;
}

function roleSynergy(members: Awakener[]): number {
  const roles = new Set(members.flatMap((m) => m.roles));
  const slots = [DPS, SUPPORT, SURVIVAL].filter((group) => group.some((r) => roles.has(r))).length;
  let edges = 0;
  for (let i = 0; i < members.length; i++) {
    for (let j = i + 1; j < members.length; j++) {
      const a = members[i]!.synergyTags.filter((t) => PAIR_TAGS.has(t));
      if (a.some((t) => members[j]!.synergyTags.includes(t))) edges++;
    }
  }
  const groups = members.map((m) => m.exclusiveGroup).filter(Boolean);
  const conflicts = groups.length - new Set(groups).size;
  const value = (slots / 3) * 0.6 + (edges / 6) * 0.4 - conflicts * 0.5;
  return Math.max(0, Math.min(1, value));
}

function counterFit(members: Awakener[], needed: CounterTag[]): number {
  if (needed.length === 0) return 0.5;
  const have = new Set<CounterTag>();
  for (const m of members) {
    for (const r of m.roles) for (const c of ROLE_COUNTER[r] ?? []) have.add(c);
    for (const t of m.synergyTags) if (SYNERGY_COUNTER[t]) have.add(SYNERGY_COUNTER[t]);
  }
  return needed.filter((c) => have.has(c)).length / needed.length;
}

function round(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

function chipFor(count: number, bucketTotal: number): string {
  if (bucketTotal < MIN_SAMPLE) return '표본 부족';
  if (count === 0) return '기록 없음';
  if (count < MIN_SAMPLE) return '표본 부족';
  return `기록 ${count.toLocaleString('ko-KR')}회`;
}

const PART_CHIP: Record<ScorePart, string> = {
  frequency: '실전 빈도',
  roleSynergy: '역할 균형',
  investment: '투자 충족',
  counter: '보스 카운터',
};

/**
 * 미보유 1인 대체: 같은 1순위 역할의 보유자 중에서 동시 편성 불가가 아닌 사람.
 * `sameRealmFirst`면 같은 영역을 먼저 본다. 그다음 개인 사용 건수 → id 순 (결정론)
 */
export function pickSubstitute(
  data: GameData,
  members: string[],
  from: string,
  candidates: string[],
  individual: Map<string, number>,
  sameRealmFirst = false,
): string | undefined {
  const origin = data.awakeners.get(from);
  const role = origin?.roles[0];
  if (!role) return undefined;
  const rest = members.filter((x) => x !== from);
  return candidates
    .filter(
      (id) =>
        !members.includes(id) &&
        data.awakeners.get(id)?.roles.includes(role) &&
        !hasExclusiveConflict(data, [...rest, id]),
    )
    .sort(
      (a, b) =>
        (sameRealmFirst
          ? Number(data.awakeners.get(b)!.realm === origin.realm) -
            Number(data.awakeners.get(a)!.realm === origin.realm)
          : 0) ||
        (individual.get(b) ?? 0) - (individual.get(a) ?? 0) ||
        a.localeCompare(b),
    )[0];
}

export function recommend(data: GameData, roster: Roster, stageId: string): RecommendResult {
  const stage = data.stages.get(stageId);
  if (!stage) throw new Error(`알 수 없는 대상: ${stageId}`);
  const owned = ownedMap(roster);
  const usable = new Map(
    [...owned].filter(([id]) => {
      const a = data.awakeners.get(id);
      return a !== undefined && stageAllows(stage, a);
    }),
  );
  const result: RecommendResult = { stage, alternatives: [], ownedCount: usable.size };
  if (usable.size < 4) {
    result.emptyReason = `이 대상에 쓸 수 있는 보유 각성체가 ${usable.size}명입니다. 4명 이상 필요합니다.`;
    return result;
  }
  // 동시에 편성할 수 없는 각성체는 한 명으로 센다 (이슈 #10)
  const exclusive = new Map<string, string[]>();
  for (const id of usable.keys()) {
    const g = data.awakeners.get(id)!.exclusiveGroup;
    if (g) exclusive.set(g, [...(exclusive.get(g) ?? []), id]);
  }
  const fieldable = usable.size - [...exclusive.values()].reduce((n, ids) => n + ids.length - 1, 0);
  if (fieldable < 4) {
    const names = [...exclusive.values()]
      .filter((ids) => ids.length > 1)
      .map((ids) => ids.map((id) => data.awakeners.get(id)!.nameKo).join('·'));
    result.emptyReason = `동시에 편성할 수 없는 각성체(${names.join(', ')})를 함께 보유하고 있어 4인 조합을 만들지 못했습니다. 이 중 한 명만 세면 ${fieldable}명입니다. 각성체를 더 보유로 표시하면 추천이 나옵니다.`;
    return result;
  }

  const bucket = bucketFor(data, stage);
  const counts = new Map<string, number>();
  if (bucket) for (const p of bucket.parties) counts.set(comboKey(p.members), p.count);
  const refCounts = bucket ? counts : seasonTotals(data);
  const bucketMax = Math.max(0, ...refCounts.values());
  const bucketTotal = bucket ? bucket.recordCount : data.aggregate.recordCount;
  const individual = new Map<string, number>();
  for (const b of bucket ? [bucket] : data.aggregate.buckets) {
    for (const a of b.awakeners) individual.set(a.id, (individual.get(a.id) ?? 0) + a.count);
  }
  const boss = stage.monsterIds.map((id) => data.monsters.get(id)).find(Boolean);
  const needed = boss?.counters ?? [];

  // ---- 후보 생성 ----
  const drafts: Draft[] = [];
  const topCombos = [...refCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, TOP_COMBOS)
    .map(([key]) => key.split('|'));
  // 큐레이션 가이드를 먼저 넣어, 같은 4인 조합이면 가이드 링크가 붙은 쪽이 남게 한다
  for (const g of data.guides) {
    if (g.stageIds.includes(stage.id)) {
      drafts.push({
        members: g.deck.members.map((m) => m.awakenerId),
        origin: 'guide',
        substitutions: [],
        guideId: g.id,
      });
    }
  }
  for (const members of topCombos) drafts.push({ members, origin: 'aggregate', substitutions: [] });

  // 역할 치환: 미보유 1인만 대체(같은 역할, 개인 사용 건수 → id 순)
  const resolved: Draft[] = [];
  for (const d of drafts) {
    const missing = d.members.filter((id) => !usable.has(id));
    if (missing.length === 0) {
      resolved.push(d);
      continue;
    }
    if (missing.length > 1) continue;
    const from = missing[0]!;
    const pick = pickSubstitute(data, d.members, from, [...usable.keys()], individual);
    if (pick) {
      resolved.push({
        ...d,
        members: d.members.map((id) => (id === from ? pick : id)),
        substitutions: [{ from, to: pick }],
        originKey: comboKey(d.members),
      });
    }
  }

  // 골격: 보유가 좁아 집계 조합이 하나도 안 맞을 때도 답을 낸다(실험)
  const byUse = [...usable.keys()].sort(
    (a, b) => (individual.get(b) ?? 0) - (individual.get(a) ?? 0) || a.localeCompare(b),
  );
  const skeleton: string[] = [];
  for (const group of [DPS, SUPPORT, SURVIVAL]) {
    const id = byUse.find(
      (x) =>
        !skeleton.includes(x) &&
        !hasExclusiveConflict(data, [...skeleton, x]) &&
        data.awakeners.get(x)!.roles.some((r) => group.includes(r)),
    );
    if (id) skeleton.push(id);
  }
  for (const id of byUse)
    if (
      skeleton.length < 4 &&
      !skeleton.includes(id) &&
      !hasExclusiveConflict(data, [...skeleton, id])
    )
      skeleton.push(id);
  resolved.push({ members: skeleton, origin: 'skeleton', substitutions: [] });

  // ---- 점수화 ----
  // 가이드 덱과 같은 4인 조합이면 대상과 무관하게 가이드를 연결한다 (이슈 #11 B)
  const guideByKey = new Map<string, string>();
  for (const g of data.guides) {
    const k = comboKey(g.deck.members.map((m) => m.awakenerId));
    if (!guideByKey.has(k)) guideByKey.set(k, g.id);
  }
  const seen = new Set<string>();
  const scored: (Recommendation & { stageGuide: boolean })[] = [];
  for (const d of resolved) {
    const key = comboKey(d.members);
    if (d.members.length < 4 || hasExclusiveConflict(data, d.members)) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    const members = d.members.map((id) => data.awakeners.get(id)!);
    const guideId = guideByKey.get(key) ?? d.guideId;
    const guide = guideId ? data.guides.find((g) => g.id === guideId) : undefined;
    const belowFloor = members
      .filter((m) => !enlightenAtLeast(usable.get(m.id)!, m.viabilityFloor))
      .map((m) => m.id);
    if (belowFloor.length > 1) continue;

    // 대체 덱은 원래 조합의 기록을 근거로 쓰되 확신도는 `주의`를 넘지 못한다
    const ownCount = refCounts.get(key) ?? 0;
    const count = ownCount > 0 || !d.originKey ? ownCount : (refCounts.get(d.originKey) ?? 0);
    const frequency =
      bucketTotal < MIN_SAMPLE || bucketMax === 0
        ? 0.5
        : Math.log(count + 1) / Math.log(bucketMax + 1);
    const parts: Record<ScorePart, number> = {
      frequency: round(frequency),
      roleSynergy: round(roleSynergy(members)),
      investment: round(
        members.reduce((acc, m) => acc + (belowFloor.includes(m.id) ? 0.25 : 1), 0) / 4,
      ),
      counter: round(counterFit(members, needed)),
    };
    const score = round(
      (Object.keys(WEIGHTS) as ScorePart[]).reduce((acc, k) => acc + WEIGHTS[k] * parts[k], 0),
    );

    const exactCount = bucket ? count : 0;
    let confidence: Confidence;
    if (exactCount === 0) confidence = '실험';
    else if (d.substitutions.length === 0 && belowFloor.length === 0 && exactCount >= SURE_SAMPLE)
      confidence = '확실';
    else confidence = '주의';

    const evidence: Evidence = exactCount > 0 ? 'reference' : 'theory';
    const bestPart = (Object.keys(WEIGHTS) as ScorePart[])
      .filter((k) => k !== 'frequency')
      .sort((a, b) => WEIGHTS[b] * parts[b] - WEIGHTS[a] * parts[a] || a.localeCompare(b))[0]!;
    const reasonChips = [
      d.substitutions.length ? `대체 ${d.substitutions.length}인` : '4인 보유',
      bucket ? chipFor(exactCount, bucketTotal) : '이 대상 기록 없음',
      PART_CHIP[bestPart],
    ];

    const sources: SourceRef[] = [
      {
        id: 'src-infokr-usage',
        kind: 'infokr-usage',
        title: `Info.kr 융재금구 ${data.aggregate.period}기 클리어 집계`,
        url: 'https://github.com/Morimenz-kr/Morimens.Info.kr',
        license: 'CC BY-NC-SA 4.0',
        retrievedAt: data.aggregate.$meta.retrievedAt,
        period: `${data.aggregate.period}기, ${data.aggregate.since}~${data.aggregate.until}`,
        sampleSize: bucketTotal,
        note: bucket
          ? '구간별 상위 100개 조합만 집계에 있음. 클리어 기록이며 실패는 없음'
          : '이 대상의 기록이 아니라 시즌 전체 합산을 참고로만 씀',
      },
    ];

    const candidate: DeckCandidate = {
      deckId: `combo-${key.replace(/\|/g, '-')}`,
      members: members.map((m) => {
        const guideMember = guide?.deck.members.find((x) => x.awakenerId === m.id);
        return {
          awakenerId: m.id,
          role: m.roles[0]!,
          wheelIds: guideMember?.wheelIds ?? m.signatureWheelIds.slice(0, 1),
          ...(guideMember?.covenantSetId ? { covenantSetId: guideMember.covenantSetId } : {}),
        };
      }),
      winPlan: guide?.deck.winPlan ?? winPlanFor(members),
      reasonChips,
      confidence,
      evidence,
      sources,
      score,
      scoreParts: parts,
    };

    scored.push({
      candidate,
      comboCount: exactCount,
      substitutions: d.substitutions,
      belowFloor,
      guideId,
      // 이 대상용 큐레이션 가이드 그대로(대체 없음)
      stageGuide: d.origin === 'guide' && d.substitutions.length === 0,
      factLine: factLine(
        data,
        stage,
        bucket,
        exactCount,
        d.substitutions.length > 0 && ownCount === 0,
      ),
    });
  }

  // ---- 정렬·중복 제거 ----
  // 정책 (이슈 #11 A): 이 대상의 큐레이션 가이드 덱(대체 없음)이 먼저, 그다음 점수, 그다음 deckId.
  // 가이드가 여럿이면 가이드끼리 점수 → deckId 순.
  scored.sort(
    (a, b) =>
      Number(b.stageGuide) - Number(a.stageGuide) ||
      b.candidate.score - a.candidate.score ||
      a.candidate.deckId.localeCompare(b.candidate.deckId),
  );
  const picked: Recommendation[] = [];
  for (const r of scored.map(({ stageGuide, ...rest }) => (void stageGuide, rest))) {
    const ids = r.candidate.members.map((m) => m.awakenerId);
    const overlaps = picked.some(
      (p) => p.candidate.members.filter((m) => ids.includes(m.awakenerId)).length >= 3,
    );
    if (!overlaps) picked.push(r);
    if (picked.length === 3) break;
  }

  result.top = picked[0];
  result.alternatives = picked.slice(1);
  if (!result.top) {
    // 안전망: 후보가 모두 걸러졌을 때도 이유를 남긴다 (이슈 #10 B)
    result.emptyReason =
      '보유 각성체로 만들 수 있는 4인 조합이 모두 걸러졌습니다(동시 편성 불가 또는 깨달음 부족). 보유·깨달음 단계를 확인해 주세요.';
  }
  if (result.top && result.top.candidate.confidence !== '확실') {
    result.warning =
      result.top.candidate.confidence === '실험'
        ? '이 대상에서 이 조합의 클리어 기록이 없습니다. 규칙으로 고른 덱입니다.'
        : '대체 인원이 있거나 기록이 적습니다. 대체 덱도 함께 보세요.';
  }
  return result;
}

export function winPlanFor(members: Awakener[]): string {
  const tags = new Set(members.flatMap((m) => m.synergyTags));
  const plan =
    ['tentacle', 'counter', 'sacrifice', 'poison', 'bleed', 'corrosion', 'crit'].find((t) =>
      tags.has(t),
    ) ?? 'strength';
  const label: Record<string, string> = {
    poison: '중독을 쌓아 지속 피해로 끝낸다',
    bleed: '출혈을 쌓아 지속 피해로 끝낸다',
    counter: '방어막·반격으로 버티며 깎는다',
    tentacle: '촉수를 늘려 일제 공격으로 끝낸다',
    crit: '크리티컬 버프를 모아 폭발로 끝낸다',
    sacrifice: '희생을 쌓아 한 번에 터뜨린다',
    corrosion: '부식을 쌓아 방어를 녹인다',
    strength: '힘을 쌓아 주딜러 폭발로 끝낸다',
  };
  return label[plan]!;
}

function factLine(
  data: GameData,
  stage: Stage,
  bucket: AggregateBucket | undefined,
  count: number,
  viaSubstitution: boolean,
): string {
  const until = data.aggregate.until;
  if (!bucket)
    return `${stage.title} · 이 대상의 공개 클리어 기록 없음 (Info.kr ${data.aggregate.period}기 집계, ${until} 기준)`;
  const head = `${data.aggregate.period}기 · ${bucket.wave}구역 · ${bucket.grade}급`;
  if (bucket.recordCount < MIN_SAMPLE) return `${head} · 표본 부족 (Info.kr, ${until} 기준)`;
  if (count === 0) return `${head} · 이 조합의 클리어 기록 없음 (Info.kr 상위 조합 기준, ${until})`;
  if (viaSubstitution)
    return `${head} · 1인 대체 전 원래 조합으로 ${count.toLocaleString('ko-KR')}회 클리어 기록 (Info.kr, ${until} 기준)`;
  if (count < MIN_SAMPLE)
    return `${head} · 이 조합 기록 ${count}회, 표본 부족 (Info.kr, ${until} 기준)`;
  return `${head} · 이 조합으로 ${count.toLocaleString('ko-KR')}회 클리어 기록 (Info.kr, ${until} 기준)`;
}
