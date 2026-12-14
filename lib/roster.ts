import { RosterSchema, type Enlighten, type Roster } from '@/lib/schema';

export const ENLIGHTEN_ORDER: Enlighten[] = ['E0', 'E1', 'E2', 'E3', 'OE', 'AA'];

export function enlightenAtLeast(value: Enlighten, floor: Enlighten): boolean {
  return ENLIGHTEN_ORDER.indexOf(value) >= ENLIGHTEN_ORDER.indexOf(floor);
}

/** 빠른 입력 모드: "일단 다 보유"에서 시작한다(신규 유저 기본값, PRD F1) */
export function fullRoster(awakenerIds: string[], now: string): Roster {
  return {
    schemaVersion: 2,
    updatedAt: now,
    awakeners: [...awakenerIds].sort().map((id) => ({ id, owned: true, enlighten: 'E0' })),
    wheels: [],
    covenants: [],
    posses: [],
  };
}

export function ownedMap(roster: Roster): Map<string, Enlighten> {
  return new Map(roster.awakeners.filter((a) => a.owned).map((a) => [a.id, a.enlighten]));
}

/** 내보낸 JSON 가져오기. 형식이 틀리면 에러 메시지를 돌려준다 */
export function parseRosterJson(
  text: string,
): { ok: true; roster: Roster } | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'JSON 형식이 아닙니다' };
  }
  const parsed = RosterSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: '로스터 형식(schemaVersion 2)이 아닙니다' };
  return { ok: true, roster: parsed.data };
}
