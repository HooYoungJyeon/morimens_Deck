import { describe, expect, it } from 'vitest';
import { enlightenAtLeast, fullRoster, ownedMap, parseRosterJson } from '@/lib/roster';

describe('로스터', () => {
  it('빠른 모드: 전부 보유 E0으로 시작', () => {
    const r = fullRoster(['b', 'a'], '2026-12-14T00:00:00Z');
    expect(r.awakeners).toEqual([
      { id: 'a', owned: true, enlighten: 'E0' },
      { id: 'b', owned: true, enlighten: 'E0' },
    ]);
    expect(ownedMap(r).size).toBe(2);
  });

  it('내보낸 JSON을 그대로 가져온다, 틀린 형식은 거부', () => {
    const r = fullRoster(['a'], '2026-12-14T00:00:00Z');
    const back = parseRosterJson(JSON.stringify(r));
    expect(back.ok && back.roster).toEqual(r);
    expect(parseRosterJson('{').ok).toBe(false);
    expect(parseRosterJson(JSON.stringify({ ...r, schemaVersion: 1 })).ok).toBe(false);
  });

  it('돌파 비교', () => {
    expect(enlightenAtLeast('E2', 'E1')).toBe(true);
    expect(enlightenAtLeast('E0', 'E1')).toBe(false);
    expect(enlightenAtLeast('AA', 'OE')).toBe(true);
  });
});
