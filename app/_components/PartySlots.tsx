import type { DeckGuide } from '@/lib/schema';
import { Pending } from './GearBadges';
import { AwakenerSlot } from './AwakenerSlot';

/** 4슬롯 + 포세(조합 공통). ≥1024 가로 · 768~1023 2×2 · ≤767 가로 스크롤 */
export function PartySlots({
  members,
  guide,
  onOpen,
}: {
  members: string[];
  guide?: DeckGuide;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="party-slots">
      {members.map((id, i) => (
        <AwakenerSlot key={id} index={i} awakenerId={id} guide={guide} onOpen={onOpen} />
      ))}
      <div className="aw-slot posse-slot">
        <span className="slot-no">포세</span>
        <span className="slot-name">조합 공통</span>
        <Pending />
      </div>
    </div>
  );
}
