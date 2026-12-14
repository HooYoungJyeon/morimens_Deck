import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  awakenersUsage,
  buildCompositions,
  compositionFile,
  coveragePct,
  fixedCaption,
} from '@/lib/compositions';
import { gameData, topCompositions } from '@/lib/data';
import { ROSTER_CTA, matchCompositions } from '@/lib/engine/match';
import { FORBIDDEN_WORDS, LIMITS, charLength } from '@/lib/guides/lint';
import { fullRoster } from '@/lib/roster';
import { CompositionFileSchema, type Roster } from '@/lib/schema';

const data = gameData();
const top = topCompositions();
const all = fullRoster([...data.awakeners.keys()], '2026-12-14T00:00:00.000Z');
function only(ids: string[]): Roster {
  return { ...all, awakeners: all.awakeners.map((a) => ({ ...a, owned: ids.includes(a.id) })) };
}

describe('data/compositions/top.json (이슈 #14 §7.1)', () => {
  it('스키마를 지키고, 지금 집계로 다시 만든 값과 같다', () => {
    expect(CompositionFileSchema.safeParse(top).success).toBe(true);
    expect(compositionFile(data)).toEqual(top);
  });

  it('1위는 탄망·머피/미리암/툴루/신왕·툴루, 9,575회, 17.20%, 35/35', () => {
    const r1 = top.items[0]!;
    expect(r1.rank).toBe(1);
    expect(r1.members).toEqual(['Murphy_Fauxborn', 'miryam', 'tulu', 'tulu_godking']);
    expect(r1.key).toBe('Murphy_Fauxborn|miryam|tulu|tulu_godking');
    expect(r1.id).toBe('miryam-murphy-fauxborn-tulu-tulu-godking');
    expect(r1.clears).toBe(9575);
    expect(r1.sharePct).toBe(17.2);
    expect([r1.bucketsCovered, r1.bucketTotal]).toEqual([35, 35]);
    expect(r1.guideId).toBe('mountain-parasite-tulu');
  });

  it('이슈 표 §3.1의 15개 순서·건수·점유율·구역 수와 같다', () => {
    const expected = [
      ['Murphy_Fauxborn|miryam|tulu|tulu_godking', 9575, 17.2, 35],
      ['24|nautila|ogier|tawil', 1164, 3.03, 33],
      ['murphy|salvador|saya|vortice', 1131, 2.42, 34],
      ['caraboo|doll_inferno|lily|xu', 449, 1.68, 29],
      ['caraboo|doll_inferno|karen|xu', 487, 1.2, 30],
      ['clementine|horla|kathigu-ra|vivian', 548, 1.19, 33],
      ['24|doll|ogier|tawil', 435, 0.9, 20],
      ['arachne|horla|lotan_cetarchon|mouchette', 280, 0.79, 24],
      ['doll_inferno|lily|nymphaea|xu', 564, 0.75, 31],
      ['Murphy_Fauxborn|goliath|tulu|tulu_godking', 410, 0.75, 32],
      ['arachne|castor|horla|pollux', 612, 0.63, 22],
      ['arachne|castor|clementine|pollux', 517, 0.56, 23],
      ['arachne|helot|helot_catena|thais', 296, 0.56, 23],
      ['caraboo|murphy|saya|vortice', 216, 0.52, 19],
      ['celeste|murphy|saya|vortice', 214, 0.48, 27],
    ];
    expect(top.items.map((c) => [c.key, c.clears, c.sharePct, c.bucketsCovered])).toEqual(expected);
  });

  it('불변식: id 유일 · 4인 · 구역 수 ≤ 35 · 점유율 합 < 100 · 순위 1..15', () => {
    const ids = top.items.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(top.items.every((c) => c.members.length === 4)).toBe(true);
    expect(top.items.every((c) => c.bucketsCovered <= c.bucketTotal)).toBe(true);
    expect(top.items.reduce((n, c) => n + c.sharePct, 0)).toBeLessThan(100);
    expect(top.items.map((c) => c.rank)).toEqual(top.items.map((_, i) => i + 1));
    expect(top.window).toEqual({
      season: 75,
      since: '2026-12-07',
      until: '2026-12-13',
      clears: 68762,
      buckets: 35,
    });
  });

  it('planLine은 40자 이하이고 금지어가 없다', () => {
    for (const c of buildCompositions(data, {}, 200)) {
      expect(charLength(c.planLine), c.key).toBeLessThanOrEqual(LIMITS.winPlan);
      for (const w of FORBIDDEN_WORDS) expect(c.planLine, c.key).not.toContain(w);
    }
  });

  it('고정 캡션: 상위 100개가 버킷 클리어의 평균 59.1%를 덮음', () => {
    expect(coveragePct(data.aggregate)).toBe(59.1);
    expect(top.coveragePct).toBe(59.1);
    expect(fixedCaption(top.coveragePct)).toBe(
      '상위 100위 밖 조합은 집계에 없음 · 상위 100개가 버킷 클리어의 평균 59.1%를 덮음 · 클리어 기록만 있음',
    );
  });

  it('구역 필터: 3구역만 보면 버킷 7개 기준으로 다시 계산한다', () => {
    const w3 = buildCompositions(data, { wave: 3 }, 15);
    expect(w3[0]!.bucketTotal).toBe(7);
    expect(w3.every((c) => c.buckets.every((b) => b.wave === 3))).toBe(true);
  });

  it('재생성하면 diff가 0이다', () => {
    const before = readFileSync('data/compositions/top.json', 'utf8');
    execFileSync('npx', ['tsx', 'scripts/build-compositions.ts'], { stdio: 'ignore' });
    expect(readFileSync('data/compositions/top.json', 'utf8')).toBe(before);
  }, 60_000);
});

describe('캐릭터 사용률 (§3.2)', () => {
  it('상위 5: 신왕·툴루 29.1 / 툴루 23.5 / 탄망·머피 22.6 / 미리암 22.1 / 아라크네 13.0', () => {
    const usage = awakenersUsage(data.aggregate).slice(0, 5);
    expect(usage.map((u) => [data.awakeners.get(u.id)!.nameKo, u.usagePct])).toEqual([
      ['신왕·툴루', 29.1],
      ['툴루', 23.5],
      ['탄망 · 머피', 22.6],
      ['미리암', 22.1],
      ['아라크네', 13.0],
    ]);
    expect(usage[0]!.clears).toBe(20297);
    expect(usage.every((u) => u.bucketsCovered === 35)).toBe(true);
  });

  it('4인 편성이므로 전체 합은 400%에 가깝다', () => {
    const sum = awakenersUsage(data.aggregate).reduce((n, u) => n + u.usagePct, 0);
    expect(Math.abs(sum - 400)).toBeLessThan(1);
  });
});

describe('matchCompositions (§6)', () => {
  const items = top.items;
  const every = buildCompositions(data);

  it('로스터 미저장: 보유 필터 없이 Top 15 + CTA, 전원 보유를 내 보유로 부르지 않는다', () => {
    const r = matchCompositions(data, all, items, { ownedOnly: true, rosterSaved: false });
    expect(r.rosterApplied).toBe(false);
    expect(r.cta).toBe(ROSTER_CTA);
    expect(r.rows).toHaveLength(15);
    expect(r.rows.every((x) => x.tier === 'unfiltered' && x.ownedCount === undefined)).toBe(true);
  });

  it('슬롯 2명만 놓아도 그 둘이 든 조합만 남는다(전체 조합에서)', () => {
    const r = matchCompositions(data, null, every, { placed: ['tulu', 'miryam'] });
    expect(r.rows.length).toBeGreaterThan(1);
    expect(
      r.rows.every((x) => x.comp.members.includes('tulu') && x.comp.members.includes('miryam')),
    ).toBe(true);
    expect(r.rows[0]!.comp.key).toBe('Murphy_Fauxborn|miryam|tulu|tulu_godking');
  });

  it('정확히 이 4인만: 4명이 정확히 같은 조합 하나', () => {
    const placed = ['tulu', 'miryam', 'tulu_godking', 'Murphy_Fauxborn'];
    const r = matchCompositions(data, null, every, { placed, exact: true });
    expect(r.rows.map((x) => x.comp.key)).toEqual(['Murphy_Fauxborn|miryam|tulu|tulu_godking']);
    expect(matchCompositions(data, null, every, { placed: ['tulu'], exact: true }).rows).toEqual(
      [],
    );
  });

  it('보유 3명이면 1자리 교체(원래 → 대체), 2명 이하는 그 외로 내려간다', () => {
    const roster = only(['tulu', 'miryam', 'tulu_godking', 'goliath', 'lily', 'ryker']);
    const r = matchCompositions(data, roster, items, { ownedOnly: true, rosterSaved: true });
    expect(r.rosterApplied).toBe(true);
    const first = r.rows[0]!;
    expect(first.comp.rank).toBe(1);
    expect(first.tier).toBe('substituted');
    expect(first.substitution?.from).toBe('Murphy_Fauxborn');
    expect(first.basis).toBe('원 조합');
    const tiers = r.rows.map((x) => x.tier);
    expect(tiers.lastIndexOf('substituted')).toBeLessThan(tiers.indexOf('other'));
    expect(r.rows.filter((x) => x.tier === 'other').every((x) => (x.ownedCount ?? 0) <= 3)).toBe(
      true,
    );
  });

  it('4인 전부 보유면 4인 그대로가 맨 위', () => {
    const roster = only(['tulu', 'miryam', 'tulu_godking', 'Murphy_Fauxborn']);
    const r = matchCompositions(data, roster, items, { ownedOnly: true, rosterSaved: true });
    expect(r.rows[0]!.tier).toBe('exact');
    expect(r.rows[0]!.comp.rank).toBe(1);
  });

  it('동시 편성 불가 조합은 제외한다', () => {
    const fake = { ...items[0]!, members: ['ramona', 'ramona_timeworn', 'lily', 'xu'] };
    const r = matchCompositions(data, null, [fake]);
    expect(r.rows).toEqual([]);
  });

  it('대체 인원은 같은 역할이고, 동시 편성 불가가 생기지 않는다', () => {
    const roster = only(['tulu', 'miryam', 'tulu_godking', ...data.awakeners.keys()].slice(0, 30));
    const r = matchCompositions(data, roster, every, { ownedOnly: true, rosterSaved: true });
    for (const x of r.rows.filter((row) => row.substitution)) {
      const { from, to } = x.substitution!;
      expect(data.awakeners.get(to)!.roles).toContain(data.awakeners.get(from)!.roles[0]);
      const members = x.comp.members.map((id) => (id === from ? to : id));
      const groups = members.map((id) => data.awakeners.get(id)!.exclusiveGroup).filter(Boolean);
      expect(new Set(groups).size).toBe(groups.length);
    }
  });
});
