import { gameData } from '@/lib/data';

/** 명륜·비밀계약 카탈로그. 추천 세팅은 P1에서 붙인다 */
export default function GearPage() {
  const data = gameData();
  const wheels = [...data.wheels.values()].sort((a, b) => a.nameKo.localeCompare(b.nameKo, 'ko'));
  const covenants = [...data.covenants.values()].sort((a, b) =>
    a.nameKo.localeCompare(b.nameKo, 'ko'),
  );
  return (
    <>
      <h1>명륜·계약</h1>
      <p className="banner">
        카탈로그 목록입니다. 각성체별 추천 명륜·계약 세트는 준비 중입니다(P1).
      </p>
      <h2>명륜 {wheels.length}개</h2>
      <ul className="grid plain">
        {wheels.map((w) => (
          <li key={w.id} className="card" style={{ margin: 0 }}>
            <b>{w.nameKo}</b>
            <p className="small muted" style={{ margin: 0 }}>
              {w.rarity}
              {w.ownerAwakenerId
                ? ` · 전용: ${data.awakeners.get(w.ownerAwakenerId)?.nameKo ?? w.ownerAwakenerId}`
                : ''}
            </p>
          </li>
        ))}
      </ul>
      <h2>비밀계약 세트 {covenants.length}개</h2>
      <ul className="grid plain">
        {covenants.map((c) => (
          <li key={c.id} className="card" style={{ margin: 0 }}>
            <b>{c.nameKo}</b>
          </li>
        ))}
      </ul>
    </>
  );
}
