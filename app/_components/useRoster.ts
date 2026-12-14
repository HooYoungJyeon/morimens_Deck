'use client';

import { useCallback, useEffect, useState } from 'react';
import { gameData } from '@/lib/data';
import { fullRoster } from '@/lib/roster';
import { ROSTER_STORAGE_KEY, RosterSchema, type Roster } from '@/lib/schema';

/** 브라우저 localStorage에만 저장한다. 서버 전송 없음 (PRD F1, 7.1) */
export function useRoster() {
  const [roster, setRoster] = useState<Roster | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const ids = [...gameData().awakeners.keys()];
    const fallback = fullRoster(ids, new Date().toISOString());
    let initial = fallback;
    let found = false;
    try {
      const raw = window.localStorage.getItem(ROSTER_STORAGE_KEY);
      const parsed = raw ? RosterSchema.safeParse(JSON.parse(raw)) : undefined;
      if (parsed?.success) {
        found = true;
        // 새 각성체가 카탈로그에 추가되면 "보유" 기본값으로 붙인다
        const known = new Set(parsed.data.awakeners.map((a) => a.id));
        initial = {
          ...parsed.data,
          awakeners: [
            ...parsed.data.awakeners,
            ...fallback.awakeners.filter((a) => !known.has(a.id)),
          ],
        };
      }
    } catch {
      // 저장소 접근 불가(사생활 모드 등): 기본값 사용
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage는 마운트 후에만 읽을 수 있다
    setRoster(initial);
    setSaved(found);
  }, []);

  const save = useCallback((next: Roster) => {
    const stamped = { ...next, updatedAt: new Date().toISOString() };
    setRoster(stamped);
    try {
      window.localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(stamped));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, []);

  return { roster, saved, save };
}
