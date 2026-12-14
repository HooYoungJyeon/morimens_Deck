/**
 * 슬롯·드로어에 보여 줄 장비 값. 데이터에 있는 값만 쓴다 — 추정으로 빈칸을 채우지 않는다 (§5.7).
 * - 조합에 큐레이션 가이드가 있으면 그 덱의 명륜·계약 (근거 등급은 가이드 덱 등급)
 * - 없으면 카탈로그의 전용 명륜만 (Info.kr 명륜 목록의 소유 각성체 표기)
 * - 포세·부옵·주옵은 P1(캐릭터 Best 세팅) 데이터 전까지 "세팅 준비 중"
 */
import type { GameData } from '@/lib/data';
import type { DeckGuide, Evidence } from '@/lib/schema';

export interface GearValue {
  label: string;
  evidence: Evidence;
  source: string;
}

export interface GearView {
  wheels: GearValue[];
  altWheels: GearValue[];
  covenant?: GearValue;
  /** 값의 출처 묶음 설명 */
  basis: 'guide' | 'catalog' | 'none';
}

export function gearFor(data: GameData, awakenerId: string, guide?: DeckGuide): GearView {
  const wheelName = (id: string) => data.wheels.get(id)?.nameKo ?? id;
  const member = guide?.deck.members.find((m) => m.awakenerId === awakenerId);
  if (guide && member) {
    const src = `가이드 「${guide.name}」`;
    const ev = guide.deck.evidence;
    return {
      basis: 'guide',
      wheels: member.wheelIds.map((id) => ({ label: wheelName(id), evidence: ev, source: src })),
      altWheels: (member.altWheelIds ?? []).map((id) => ({
        label: wheelName(id),
        evidence: ev,
        source: src,
      })),
      ...(member.covenantSetId
        ? {
            covenant: {
              label: data.covenants.get(member.covenantSetId)?.nameKo ?? member.covenantSetId,
              evidence: ev,
              source: src,
            },
          }
        : {}),
    };
  }
  const a = data.awakeners.get(awakenerId);
  const signature = (a?.signatureWheelIds ?? []).filter((id) => data.wheels.has(id));
  return {
    basis: signature.length ? 'catalog' : 'none',
    wheels: signature.slice(0, 2).map((id) => ({
      label: wheelName(id),
      evidence: 'reference',
      source: 'Info.kr 명륜 목록(전용 명륜)',
    })),
    altWheels: [],
  };
}
