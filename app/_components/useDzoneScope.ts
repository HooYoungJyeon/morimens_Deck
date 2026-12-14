'use client';

import { useCallback, useEffect, useState } from 'react';

const KEY = 'morimens-deck:dzone-wave';

/** 구역 필터(전체 / 1~5구역). 탭을 옮겨도 유지되도록 localStorage에 마지막 값만 둔다 */
export function useDzoneScope() {
  const [wave, setWaveState] = useState<number | undefined>(undefined);
  useEffect(() => {
    try {
      const v = Number(window.localStorage.getItem(KEY));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage는 마운트 후에만 읽을 수 있다
      if (v >= 1 && v <= 5) setWaveState(v);
    } catch {
      // 무시
    }
  }, []);
  const setWave = useCallback((next: number | undefined) => {
    setWaveState(next);
    try {
      if (next) window.localStorage.setItem(KEY, String(next));
      else window.localStorage.removeItem(KEY);
    } catch {
      // 무시
    }
  }, []);
  return { wave, setWave };
}
