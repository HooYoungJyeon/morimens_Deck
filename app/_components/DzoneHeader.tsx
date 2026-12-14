'use client';

import Link from 'next/link';
import { gameData } from '@/lib/data';

/** 콘텐츠 탭(통계 요약 | 파티 조합) + 시즌·구역 셀렉트 + 안내 배너 2개 (§4.1) */
export function DzoneHeader({
  active,
  wave,
  onWave,
}: {
  active: 'summary' | 'party';
  wave: number | undefined;
  onWave: (wave: number | undefined) => void;
}) {
  const { aggregate } = gameData();
  const waves = [...new Set(aggregate.buckets.map((b) => b.wave))].sort((a, b) => a - b);
  return (
    <>
      <nav aria-label="융재금구 보기">
        <ul className="tabs">
          <li>
            <Link href="/" aria-current={active === 'summary' ? 'page' : undefined}>
              통계 요약
            </Link>
          </li>
          <li>
            <Link href="/compositions" aria-current={active === 'party' ? 'page' : undefined}>
              파티 조합
            </Link>
          </li>
        </ul>
      </nav>
      <div className="scope-bar">
        <label>
          시즌
          <select value={aggregate.period} disabled aria-describedby="season-note">
            <option value={aggregate.period}>
              {aggregate.period}기 ({aggregate.since}~{aggregate.until})
            </option>
          </select>
        </label>
        <label>
          구역
          <select
            value={wave ?? ''}
            onChange={(e) => onWave(e.target.value ? Number(e.target.value) : undefined)}
          >
            <option value="">전체</option>
            {waves.map((w) => (
              <option key={w} value={w}>
                {w}구역
              </option>
            ))}
          </select>
        </label>
        <span id="season-note" className="small muted">
          클리어 {aggregate.recordCount.toLocaleString('ko-KR')}건 · Info.kr{' '}
          {aggregate.$meta.retrievedAt} 스냅샷
        </span>
      </div>
      <p className="banner">상위 100위 밖 조합은 집계에 없습니다(버킷마다 상위 100개만 제공).</p>
      <p className="banner">클리어 기록만 있습니다. 실패 기록·플레이어 수는 없습니다.</p>
    </>
  );
}
