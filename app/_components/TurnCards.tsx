'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cheatsheetLines, turnLabel } from '@/lib/guides/format';
import { EVIDENCE_LABEL, PHASE_LABEL, type PlayCard } from '@/lib/schema';

type Mode = 'cheat' | 'one';
const SWIPE_PX = 50;

/**
 * ② 30초 계층 (PRD 8.3, 9.3).
 * - 치트시트: 카드마다 한 줄 + 금지 한 줄, 복사 가능
 * - 한 장씩: 큰 글씨 1장, 하단 고정 이전/다음, 스와이프, ←/→·숫자 키
 */
export function TurnCards({ cards }: { cards: PlayCard[] }) {
  const [mode, setMode] = useState<Mode>('cheat');
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState('');
  const touchX = useRef<number | null>(null);
  const last = cards.length - 1;

  const go = useCallback((next: number) => setIndex(Math.max(0, Math.min(last, next))), [last]);

  useEffect(() => {
    if (mode !== 'one') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (/^[1-9]$/.test(e.key)) go(Number(e.key) - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, index, go]);

  const lines = cheatsheetLines({ playCards: cards });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied('복사했습니다');
    } catch {
      setCopied('복사할 수 없습니다. 길게 눌러 직접 복사하세요');
    }
  };

  const card = cards[index]!;

  return (
    <section className="card" aria-label="턴 카드">
      <div className="mode-switch" role="tablist" aria-label="보기 방식">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'cheat'}
          onClick={() => setMode('cheat')}
        >
          치트시트
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'one'}
          onClick={() => setMode('one')}
        >
          한 장씩
        </button>
      </div>

      {mode === 'cheat' ? (
        <>
          <ul className="cheat" aria-label="치트시트">
            {lines.map((line) => (
              <li key={line} className={line.startsWith('금지') ? 'warn small' : ''}>
                {line}
              </li>
            ))}
          </ul>
          <p>
            <button type="button" onClick={copy}>
              복사
            </button>{' '}
            <span role="status" className="small muted">
              {copied}
            </span>
          </p>
        </>
      ) : (
        <>
          <article
            className="play-card"
            aria-live="polite"
            onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
            onTouchEnd={(e) => {
              const start = touchX.current;
              const end = e.changedTouches[0]?.clientX;
              touchX.current = null;
              if (start === null || end === undefined) return;
              if (end - start <= -SWIPE_PX) go(index + 1);
              else if (end - start >= SWIPE_PX) go(index - 1);
            }}
          >
            <p className="small muted">
              {turnLabel(card.turn)} · {PHASE_LABEL[card.phase]} · {index + 1}/{cards.length} · 근거{' '}
              {EVIDENCE_LABEL[card.evidence]}
            </p>
            <p className="play-cue">{card.cue}</p>
            <p className="play-action">→ {card.action}</p>
            <p className="muted">{card.why}</p>
            {card.fallback && <p>아니면: {card.fallback}</p>}
            {card.avoid && <p className="warn">✕ {card.avoid}</p>}
          </article>
          <div className="pager">
            <button type="button" onClick={() => go(index - 1)} disabled={index === 0}>
              ◀ 이전
            </button>
            <button type="button" onClick={() => go(index + 1)} disabled={index === last}>
              다음 ▶
            </button>
          </div>
        </>
      )}
    </section>
  );
}
