import { awakenersUsage } from '@/lib/compositions';
import { gameData } from '@/lib/data';
import { ROLE_LABEL } from '@/lib/schema';
import { RealmBadge } from '../_components/RealmBadge';

/** P1(캐릭터별 Best 세팅) 자리. 세팅 데이터가 들어오기 전까지 목록과 역할·영역만 보인다 */
export default function CharactersPage() {
  const data = gameData();
  const usage = new Map(awakenersUsage(data.aggregate).map((u) => [u.id, u.usagePct]));
  const list = [...data.awakeners.values()].sort(
    (a, b) => (usage.get(b.id) ?? 0) - (usage.get(a.id) ?? 0) || a.id.localeCompare(b.id),
  );
  return (
    <>
      <h1>각성체 (Best 세팅)</h1>
      <p className="banner">
        각성체별 명륜·비밀계약·포세·부옵 세팅은 준비 중입니다(P1). 지금은 역할·영역과 융재금구
        사용률만 보여 줍니다.
      </p>
      <ul className="grid plain">
        {list.map((a) => (
          <li key={a.id} className="card" style={{ margin: 0 }}>
            <b>{a.nameKo}</b>
            <p className="small" style={{ margin: '4px 0' }}>
              <RealmBadge realm={a.realm} /> · {a.roles.map((r) => ROLE_LABEL[r]).join(', ')}
              {a.rolesAuto ? ' (자동 추정)' : ''}
            </p>
            <p className="small muted num" style={{ margin: 0 }}>
              사용률 {(usage.get(a.id) ?? 0).toFixed(1)}% ·{' '}
              <span className="pending">세팅 준비 중</span>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
