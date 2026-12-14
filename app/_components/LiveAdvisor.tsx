'use client';

import { useMemo, useState } from 'react';
import { gameData } from '@/lib/data';
import { LIVE_STACKS, scoreLiveTurn } from '@/lib/engine/live';
import type { IntentKind } from '@/lib/schema';
import { LiveResults } from './LiveResults';

const INTENTS: { value: IntentKind; label: string }[] = [
  { value: 'ATTACK', label: '공격' },
  { value: 'ATTACK_MULTI', label: '연타' },
  { value: 'DEFEND', label: '방어' },
  { value: 'BUFF', label: '강화' },
  { value: 'DEBUFF', label: '약화' },
  { value: 'SPECIAL', label: '특수' },
];
const MAX_HAND = 6;

/** 입력 상태는 이 컴포넌트 메모리에만 있다. 저장하지 않는다 */
export function LiveAdvisor() {
  const data = gameData();
  const [guideId, setGuideId] = useState(data.guides[0]?.id ?? '');
  const [hand, setHand] = useState<string[]>([]);
  const [intent, setIntent] = useState<IntentKind>('ATTACK');
  const [turn, setTurn] = useState(1);
  const [energy, setEnergy] = useState(3);
  const [low, setLow] = useState(false);
  const [frenzy, setFrenzy] = useState(0);
  const [shield, setShield] = useState(false);

  const guide = data.guides.find((g) => g.id === guideId);
  const deckCards = useMemo(
    () =>
      [...data.cards.values()].filter((c) =>
        guide?.deck.members.some((m) => m.awakenerId === c.ownerId),
      ),
    [data, guide],
  );

  const recs = useMemo(
    () =>
      hand.length === 0
        ? []
        : scoreLiveTurn(data, {
            turn,
            energy,
            handCardIds: hand,
            enemyIntent: intent,
            bossHpBand: low ? 'LE50' : 'GT50',
            stacks: { [LIVE_STACKS.bossFrenzy]: frenzy, [LIVE_STACKS.bossShield]: shield ? 1 : 0 },
          }),
    [data, hand, turn, energy, intent, low, frenzy, shield],
  );

  const toggle = (id: string) =>
    setHand((h) =>
      h.includes(id) ? h.filter((x) => x !== id) : h.length < MAX_HAND ? [...h, id] : h,
    );

  return (
    <>
      <LiveResults recs={recs} />
      <label>
        덱{' '}
        <select
          value={guideId}
          onChange={(e) => {
            setGuideId(e.target.value);
            setHand([]);
          }}
        >
          {data.guides.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>

      <h2 className="small">
        ① 손패 ({hand.length}/{MAX_HAND})
      </h2>
      <div className="tap-grid">
        {deckCards.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={hand.includes(c.id)}
            className={hand.includes(c.id) ? 'on' : ''}
            onClick={() => toggle(c.id)}
          >
            {data.awakeners.get(c.ownerId)?.nameKo} {c.nameKo}
            <span className="muted small"> {c.cost === null ? '폭발' : c.cost}</span>
          </button>
        ))}
      </div>
      <p>
        <button type="button" onClick={() => setHand([])}>
          손패 비우기
        </button>
      </p>

      <h2 className="small">② 적 의도</h2>
      <div className="tap-grid">
        {INTENTS.map((i) => (
          <button
            key={i.value}
            type="button"
            aria-pressed={intent === i.value}
            className={intent === i.value ? 'on' : ''}
            onClick={() => setIntent(i.value)}
          >
            {i.label}
          </button>
        ))}
      </div>

      <h2 className="small">③ 턴 · ④ 산출력 · ⑤ 보스 HP</h2>
      <div className="tap-grid">
        <button type="button" onClick={() => setTurn((t) => Math.max(1, t - 1))}>
          턴 −
        </button>
        <span className="big">{turn}턴</span>
        <button type="button" onClick={() => setTurn((t) => t + 1)}>
          턴 +
        </button>
        <button type="button" onClick={() => setEnergy((e) => Math.max(0, e - 1))}>
          산출력 −
        </button>
        <span className="big">{energy}</span>
        <button type="button" onClick={() => setEnergy((e) => e + 1)}>
          산출력 +
        </button>
        <button
          type="button"
          aria-pressed={low}
          className={low ? 'on' : ''}
          onClick={() => setLow((v) => !v)}
        >
          {low ? '보스 HP 50% 이하' : '보스 HP 50% 초과'}
        </button>
      </div>

      <details className="card">
        <summary>보스 스택 (「산의 기생충」)</summary>
        <div className="tap-grid">
          <button type="button" onClick={() => setFrenzy((f) => Math.max(0, f - 1))}>
            열광 −
          </button>
          <span className="big">열광 {frenzy}</span>
          <button type="button" onClick={() => setFrenzy((f) => Math.min(10, f + 1))}>
            열광 +
          </button>
          <button
            type="button"
            aria-pressed={shield}
            className={shield ? 'on' : ''}
            onClick={() => setShield((v) => !v)}
          >
            {shield ? '서리 방패 있음' : '서리 방패 없음'}
          </button>
        </div>
      </details>
      <p className="small muted">
        규칙 점수의 상대 비중입니다. 게임 화면을 읽거나 대신 누르지 않습니다. 입력은 저장되지
        않습니다.
      </p>
    </>
  );
}
