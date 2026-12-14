'use client';

import Link from 'next/link';
import { useState } from 'react';
import { turnLabel } from '@/lib/guides/format';
import { EVIDENCE_LABEL, type DeckGuide, type Phase, type PlayCard } from '@/lib/schema';

type Segment = 'opening' | 'loop' | 'peak';

const SEGMENTS: { key: Segment; label: string; phases: Phase[] }[] = [
  { key: 'opening', label: '오프닝 1~3턴', phases: ['opening'] },
  { key: 'loop', label: '루프 턴', phases: ['develop', 'closing'] },
  { key: 'peak', label: '폭발 턴', phases: ['peak'] },
];

/**
 * 운영법 (§5.5): [오프닝 1~3턴] → [루프 턴] → [폭발 턴] 칩 + 구간마다 cue → action 한 쌍 + 접지 않는 [피할 것].
 * 지금 운영법 카드는 보스 한 종 기준의 가이드뿐이라 그 사실을 함께 적는다.
 */
export function PlaybookGuide({ guide, bossName }: { guide: DeckGuide; bossName?: string }) {
  const [seg, setSeg] = useState<Segment>('opening');
  const current = SEGMENTS.find((s) => s.key === seg)!;
  const cards: PlayCard[] = guide.playCards.filter((c) => current.phases.includes(c.phase));
  return (
    <section className="card" aria-labelledby="playbook-title">
      <div className="card-head">
        <h2 id="playbook-title">턴별 운영법</h2>
        <Link href={`/decks/${guide.id}`} className="small">
          치트시트·한 장씩 보기 →
        </Link>
      </div>
      {bossName && (
        <p className="small muted">
          {bossName} 기준으로 쓴 카드입니다. 조합 공통 운영법은 준비 중입니다.
        </p>
      )}
      <div className="phase-chips" role="tablist" aria-label="운영 구간">
        {SEGMENTS.map((s, i) => (
          <span key={s.key} style={{ display: 'contents' }}>
            {i > 0 && (
              <span className="arrow" aria-hidden="true">
                →
              </span>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={seg === s.key}
              aria-controls="playbook-panel"
              onClick={() => setSeg(s.key)}
            >
              {s.label}
            </button>
          </span>
        ))}
      </div>
      <div id="playbook-panel" role="tabpanel">
        {cards.length === 0 && <p className="muted">이 구간의 카드가 아직 없습니다.</p>}
        {cards.map((c) => (
          <article key={c.id} className="play-card" style={{ marginBottom: 10, minHeight: 0 }}>
            <p className="small muted">
              {turnLabel(c.turn)} · {EVIDENCE_LABEL[c.evidence]}
            </p>
            <p className="play-cue">{c.cue}</p>
            <p className="play-action">→ {c.action}</p>
            <p className="small muted">
              {c.why}
              {c.fallback ? ` · 안 되면 ${c.fallback}` : ''}
            </p>
            <p className="avoid">⚠ 피할 것: {c.avoid}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
