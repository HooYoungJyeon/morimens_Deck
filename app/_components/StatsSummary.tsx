'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import {
  TOP_N,
  USAGE_ROWS,
  awakenersUsage,
  buildCompositions,
  coveragePct,
  fixedCaption,
} from '@/lib/compositions';
import { gameData, topCompositions } from '@/lib/data';
import { CompositionCard } from './CompositionCard';
import { DzoneHeader } from './DzoneHeader';
import { AwakenerUsageList, PartyShareList } from './UsageBarList';
import { useDzoneScope } from './useDzoneScope';

/** `/` 통계 요약: 1위 조합 + 2단 막대(캐릭터 사용률 5 : 파티 점유율 7) */
export function StatsSummary() {
  const data = gameData();
  const { wave, setWave } = useDzoneScope();
  const comps = useMemo(
    () => (wave ? buildCompositions(data, { wave }, TOP_N) : topCompositions().items),
    [data, wave],
  );
  const usage = useMemo(
    () => awakenersUsage(data.aggregate, wave ? { wave } : {}).slice(0, USAGE_ROWS),
    [data, wave],
  );
  const coverage = coveragePct(data.aggregate, wave ? { wave } : {});
  const first = comps[0];
  const scopeLabel = wave ? `${wave}구역 7개 급` : `${data.aggregate.buckets.length}개 구역·급`;

  return (
    <>
      <h1>융재금구 통계 요약</h1>
      <DzoneHeader active="summary" wave={wave} onWave={setWave} />
      {first && <CompositionCard comp={first} max={first.sharePct} variant="hero" />}
      <div className="stats-2col">
        <section className="card" aria-labelledby="usage-title">
          <div className="card-head">
            <h2 id="usage-title">
              캐릭터 사용률
              <span
                className="tip"
                title="버킷(구역×급)마다 (이 각성체가 든 클리어 / 버킷 클리어)를 구해 평균. 4인 편성이라 합은 400%"
              >
                ⓘ
              </span>
            </h2>
            <span className="small muted">{scopeLabel} 평균</span>
          </div>
          <AwakenerUsageList rows={usage} />
        </section>
        <section className="card" aria-labelledby="party-title">
          <div className="card-head">
            <h2 id="party-title">
              클리어 조합 점유율
              <span
                className="tip"
                title="점유율 = 버킷별 (조합 클리어 / 버킷 클리어)의 평균. 버킷마다 상위 100개 조합만 집계"
              >
                ⓘ
              </span>
            </h2>
            <Link href="/compositions" className="small">
              상세 조합 보기 →
            </Link>
          </div>
          <PartyShareList rows={comps} />
        </section>
      </div>
      <p className="fixed-caption">{fixedCaption(coverage)}</p>
      <p className="small muted">
        기간 {data.aggregate.period}기 {data.aggregate.since}~{data.aggregate.until} · 표본 클리어{' '}
        {data.aggregate.recordCount.toLocaleString('ko-KR')}건 · 출처 Morimens.Info.kr 공개 집계(CC
        BY-NC-SA 4.0, 변경됨)
      </p>
    </>
  );
}
