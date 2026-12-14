'use client';

import { useCallback, useState } from 'react';
import { pct } from '@/lib/compositions';
import { gameData } from '@/lib/data';
import type { Composition } from '@/lib/schema';
import { GearDrawer } from './GearDrawer';
import { PartySlots } from './PartySlots';
import { PlaybookGuide } from './PlaybookGuide';
import { ShareBar } from './ShareBar';

/** `/compositions/[id]`: 인게임 편성창 스타일 (§4.4) */
export function CompositionDetail({ comp, topShare }: { comp: Composition; topShare: number }) {
  const data = gameData();
  const guide = comp.guideId ? data.guides.find((g) => g.id === comp.guideId) : undefined;
  const [open, setOpen] = useState<string | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const { aggregate } = data;
  const byWave = new Map<number, number>();
  for (const b of comp.buckets) byWave.set(b.wave, (byWave.get(b.wave) ?? 0) + 1);

  return (
    <>
      <section className="card comp-card">
        <div className="comp-top">
          <h1 style={{ fontSize: 24, margin: 0 }}>{comp.rank}위 조합</h1>
          <span className="share">{pct(comp.sharePct)}</span>
        </div>
        <ShareBar value={comp.sharePct} max={topShare} />
        <p className="big" style={{ margin: '12px 0 0' }}>
          {comp.planLine}
        </p>
        <p className="meta num">
          {comp.clears.toLocaleString('ko-KR')}회 클리어 · {aggregate.period}기 {aggregate.since}~
          {aggregate.until} · {comp.bucketsCovered}/{comp.bucketTotal} 구역·급 · Info.kr
        </p>
      </section>

      <h2>4인 편성</h2>
      <p className="small muted">슬롯을 누르면 장비·스탯을 봅니다.</p>
      <PartySlots members={comp.members} guide={guide} onOpen={setOpen} />

      {guide ? (
        <PlaybookGuide guide={guide} bossName={data.monsters.get(guide.bossId)?.nameKo} />
      ) : (
        <section className="card" style={{ marginTop: 16 }}>
          <h2 style={{ marginTop: 0 }}>턴별 운영법</h2>
          <p className="muted">
            이 조합의 운영법 카드는 준비 중입니다(P3). 집계에는 턴 기록이 없어 추정으로 채우지
            않습니다.
          </p>
        </section>
      )}

      <details className="card">
        <summary>
          <b>구역별 기록 · 근거</b>
        </summary>
        <ul>
          {[...byWave.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([wave, n]) => (
              <li key={wave} className="num">
                {wave}구역: 7개 급 중 {n}개에 등장 · 클리어{' '}
                {comp.buckets
                  .filter((b) => b.wave === wave)
                  .reduce((s, b) => s + b.clears, 0)
                  .toLocaleString('ko-KR')}
                회
              </li>
            ))}
        </ul>
        <p className="small muted">
          점유율 = 버킷(구역×급)마다 (이 조합 클리어 / 버킷 클리어)를 구해 {comp.bucketTotal}개 버킷
          평균. 출처: Morimens.Info.kr 공개 집계(CC BY-NC-SA 4.0, 변경됨),{' '}
          {aggregate.$meta.retrievedAt} 스냅샷. 클리어 기록만 있고 실패는 없습니다.
        </p>
      </details>

      <GearDrawer awakenerId={open} guide={guide} onClose={close} />
    </>
  );
}
