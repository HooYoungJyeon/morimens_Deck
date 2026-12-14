import { gameData } from '@/lib/data';
import { RealmDot } from './RealmBadge';

/**
 * 4인 이름 슬롯. 멤버는 슬롯마다 따로 그린다 — `' · '` join 금지 (D6, 이름에 `·`가 들어 있다).
 * onPick이 있으면 슬롯이 버튼이 되어 장비 드로어를 연다.
 */
export function MemberSlots({
  members,
  onPick,
  missing = [],
  label,
}: {
  members: string[];
  onPick?: (id: string) => void;
  missing?: string[];
  label?: string;
}) {
  const { awakeners } = gameData();
  return (
    <ul className="mini-slots" aria-label={label ?? '4인 조합'}>
      {members.map((id) => {
        const a = awakeners.get(id);
        const cls = `mini-slot${missing.includes(id) ? ' missing' : ''}`;
        const body = (
          <>
            {a && <RealmDot realm={a.realm} />}
            <span>{a?.nameKo ?? id}</span>
          </>
        );
        return (
          <li key={id}>
            {onPick ? (
              <button type="button" className={cls} onClick={() => onPick(id)}>
                {body}
              </button>
            ) : (
              <span className={cls}>{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
