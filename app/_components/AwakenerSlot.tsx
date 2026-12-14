import { gameData } from '@/lib/data';
import { gearFor } from '@/lib/gear';
import { ROLE_LABEL, type DeckGuide } from '@/lib/schema';
import { GearRow, Pending } from './GearBadges';
import { RealmBadge } from './RealmBadge';

/** 편성 슬롯 1개: 번호·이름·영역·역할·명륜①②·계약·부옵 (§4.4 순서) */
export function AwakenerSlot({
  index,
  awakenerId,
  guide,
  onOpen,
}: {
  index: number;
  awakenerId: string;
  guide?: DeckGuide;
  onOpen: (id: string) => void;
}) {
  const data = gameData();
  const a = data.awakeners.get(awakenerId);
  const gear = gearFor(data, awakenerId, guide);
  const role = guide?.deck.members.find((m) => m.awakenerId === awakenerId)?.role ?? a?.roles[0];
  return (
    <button type="button" className="aw-slot" onClick={() => onOpen(awakenerId)}>
      <span className="slot-no">슬롯 {index + 1}</span>
      <span className="slot-name">{a?.nameKo ?? awakenerId}</span>
      <span>
        {a && <RealmBadge realm={a.realm} />}
        {role && <span className="small muted"> · {ROLE_LABEL[role]}</span>}
      </span>
      <GearRow k="명륜①" values={gear.wheels.slice(0, 1)} />
      <GearRow k="명륜②" values={gear.wheels.slice(1, 2)} />
      <GearRow k="계약" values={gear.covenant ? [gear.covenant] : []} />
      <div className="gear-line">
        <span className="gear-k">부옵</span>
        <Pending />
      </div>
    </button>
  );
}
