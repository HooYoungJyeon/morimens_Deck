'use client';

import { useMemo, useState } from 'react';
import { gameData } from '@/lib/data';
import { ENLIGHTEN_ORDER, fullRoster, parseRosterJson } from '@/lib/roster';
import type { Enlighten, Realm } from '@/lib/schema';
import { useRoster } from './useRoster';

const REALM_LABEL: Record<Realm, string> = {
  CHAOS: '혼돈',
  AEQUOR: '심해',
  CARO: '혈육',
  ULTRA: '초차원',
};

export function RosterEditor() {
  const { roster, saved, save } = useRoster();
  const [message, setMessage] = useState('');
  const [importText, setImportText] = useState('');
  const data = gameData();
  const groups = useMemo(() => {
    const list = [...data.awakeners.values()].sort((a, b) =>
      a.nameKo.localeCompare(b.nameKo, 'ko'),
    );
    return (Object.keys(REALM_LABEL) as Realm[]).map((realm) => ({
      realm,
      items: list.filter((a) => a.realm === realm),
    }));
  }, [data]);

  if (!roster) return <p className="muted">불러오는 중…</p>;
  const state = new Map(roster.awakeners.map((a) => [a.id, a]));
  const ownedCount = roster.awakeners.filter((a) => a.owned).length;

  const update = (id: string, patch: { owned?: boolean; enlighten?: Enlighten }) =>
    save({
      ...roster,
      awakeners: roster.awakeners.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    });

  const exportJson = async () => {
    const text = JSON.stringify(roster, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setMessage('로스터 JSON을 클립보드에 복사했습니다.');
    } catch {
      setMessage('클립보드를 쓸 수 없습니다. 아래 칸의 내용을 직접 복사하세요.');
    }
    setImportText(text);
  };

  const importJson = () => {
    const result = parseRosterJson(importText);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    save(result.roster);
    setMessage('가져왔습니다.');
  };

  return (
    <>
      <p>
        보유 {ownedCount} / {roster.awakeners.length}명 ·{' '}
        {saved ? '이 기기에 저장됨' : '아직 저장 전'}
      </p>
      <p className="muted small">
        처음에는 전부 보유로 시작합니다. 없는 각성체만 눌러서 해제하세요. 주력만 돌파 단계를 올리면
        됩니다. 기록은 이 브라우저에만 저장되고 서버로 보내지 않습니다.
      </p>
      <p>
        <button
          type="button"
          onClick={() => save(fullRoster([...data.awakeners.keys()], new Date().toISOString()))}
        >
          일단 다 보유로 되돌리기
        </button>{' '}
        <button
          type="button"
          onClick={() =>
            save({ ...roster, awakeners: roster.awakeners.map((a) => ({ ...a, owned: false })) })
          }
        >
          전부 해제
        </button>
      </p>
      {groups.map((g) => (
        <section key={g.realm}>
          <h2>{REALM_LABEL[g.realm]}</h2>
          <div className="roster-grid">
            {g.items.map((a) => {
              const entry = state.get(a.id);
              const owned = entry?.owned ?? false;
              return (
                <div key={a.id} className={`roster-cell ${owned ? 'on' : 'off'}`}>
                  <button
                    type="button"
                    aria-pressed={owned}
                    onClick={() => update(a.id, { owned: !owned })}
                  >
                    {a.nameKo}
                  </button>
                  {owned && (
                    <select
                      aria-label={`${a.nameKo} 돌파`}
                      value={entry?.enlighten ?? 'E0'}
                      onChange={(e) => update(a.id, { enlighten: e.target.value as Enlighten })}
                    >
                      {ENLIGHTEN_ORDER.map((e) => (
                        <option key={e} value={e}>
                          {e}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <details className="card">
        <summary>내보내기 / 가져오기</summary>
        <p>
          <button type="button" onClick={exportJson}>
            JSON 내보내기
          </button>{' '}
          <button type="button" onClick={importJson}>
            아래 JSON 가져오기
          </button>
        </p>
        <textarea
          aria-label="로스터 JSON"
          rows={6}
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
        />
        <p className="muted small">
          인게임 공유 코드(@@…@@) 붙여넣기는 아직 지원하지 않습니다. 형식 확인이 필요합니다.
        </p>
      </details>
      {message && <p role="status">{message}</p>}
    </>
  );
}
