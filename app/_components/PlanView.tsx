'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { gameData } from '@/lib/data';
import { recommend } from '@/lib/engine/recommend';
import { DeckCard } from './DeckCard';
import { useRoster } from './useRoster';

const LAST_STAGE_KEY = 'morimens-deck:last-stage';

export function PlanView() {
  const data = gameData();
  const { roster, saved } = useRoster();
  const stages = useMemo(() => [...data.stages.values()], [data]);
  const [stageId, setStageId] = useState('dzone-w1-g1');

  useEffect(() => {
    try {
      const last = window.localStorage.getItem(LAST_STAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage는 마운트 후에만 읽을 수 있다
      if (last && data.stages.has(last)) setStageId(last);
    } catch {
      // 무시
    }
  }, [data]);

  const choose = (id: string) => {
    setStageId(id);
    try {
      window.localStorage.setItem(LAST_STAGE_KEY, id);
    } catch {
      // 무시
    }
  };

  const result = useMemo(
    () => (roster ? recommend(data, roster, stageId) : undefined),
    [data, roster, stageId],
  );

  return (
    <>
      <label>
        대상{' '}
        <select value={stageId} onChange={(e) => choose(e.target.value)}>
          <optgroup label="스토리 보스">
            {stages
              .filter((s) => s.kind === 'STORY')
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.difficultyLabel})
                </option>
              ))}
          </optgroup>
          <optgroup label="융재금구">
            {stages
              .filter((s) => s.kind === 'DZONE')
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
          </optgroup>
        </select>
      </label>
      {roster && (
        <p className="small muted">
          {saved ? (
            <>
              내 로스터 {result?.ownedCount ?? 0}명 기준 · <Link href="/roster">로스터 고치기</Link>
            </>
          ) : (
            <>
              로스터 미입력: 모든 각성체를 가진 것으로 보고 계산합니다 ·{' '}
              <Link href="/roster">로스터 입력하기</Link>
            </>
          )}
        </p>
      )}
      <p className="small muted">
        집계: Info.kr 융재금구 {data.aggregate.period}기 ({data.aggregate.since}~
        {data.aggregate.until}) · 클리어 {data.aggregate.recordCount.toLocaleString('ko-KR')}건 ·{' '}
        {data.aggregate.$meta.retrievedAt} 스냅샷
      </p>
      {!result && <p className="muted">불러오는 중…</p>}
      {result?.emptyReason && <p className="warn">{result.emptyReason}</p>}
      {result?.top && (
        <>
          <p className="muted small">지금 조건에서 1순위</p>
          <DeckCard rec={result.top} big />
          {result.warning && <p className="warn">{result.warning}</p>}
          {result.warning && result.alternatives[0] && (
            <>
              <p className="muted small">대체 덱</p>
              <DeckCard rec={result.alternatives[0]} />
            </>
          )}
          {result.alternatives.length > (result.warning ? 1 : 0) && (
            <details className="card">
              <summary>대안 덱 {result.alternatives.length - (result.warning ? 1 : 0)}개</summary>
              {result.alternatives.slice(result.warning ? 1 : 0).map((r) => (
                <DeckCard key={r.candidate.deckId} rec={r} />
              ))}
            </details>
          )}
          <details className="card">
            <summary>근거</summary>
            <ul>
              {result.top.candidate.sources.map((s) => (
                <li key={s.id}>
                  {s.title} — {s.license}, {s.period}, 이 구간 기록{' '}
                  {s.sampleSize?.toLocaleString('ko-KR')}건
                  {s.note ? <span className="muted"> ({s.note})</span> : null}
                </li>
              ))}
            </ul>
            <p className="small muted">
              클리어 기록 건수입니다. 승률이 아니며, 기록에 없다고 약한 조합이라는 뜻은 아닙니다.
            </p>
          </details>
        </>
      )}
    </>
  );
}
