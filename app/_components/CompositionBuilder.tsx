'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  REALM_LABEL,
  TOP_N,
  buildCompositions,
  coveragePct,
  fixedCaption,
  pct,
} from '@/lib/compositions';
import { gameData } from '@/lib/data';
import { TIER_LABEL, matchCompositions, type MatchRow } from '@/lib/engine/match';
import { RealmSchema, type Realm } from '@/lib/schema';
import { CompositionCard } from './CompositionCard';
import { DzoneHeader } from './DzoneHeader';
import { GearDrawer } from './GearDrawer';
import { MemberSlots } from './MemberSlots';
import { RealmDot } from './RealmBadge';
import { useDzoneScope } from './useDzoneScope';
import { useRoster } from './useRoster';

const SLOTS_KEY = 'morimens-deck:builder-slots';
const MAX_ROWS = 30;
type Slots = [string | null, string | null, string | null, string | null];
const EMPTY: Slots = [null, null, null, null];

function CompositionRow({ row, onPick }: { row: MatchRow; onPick: (id: string) => void }) {
  const { awakeners } = gameData();
  const { comp, substitution } = row;
  const name = (id: string) => awakeners.get(id)?.nameKo ?? id;
  return (
    <li className={`comp-row${row.tier === 'other' ? ' dim' : ''}`}>
      <span className="rank">{comp.rank}위</span>
      <div style={{ minWidth: 0 }}>
        <MemberSlots
          members={comp.members}
          onPick={onPick}
          missing={substitution ? [substitution.from] : []}
        />
        <p className="small" style={{ margin: '4px 0 0' }}>
          {row.tier !== 'unfiltered' && (
            <span className="tier-label">
              {TIER_LABEL[row.tier]}
              {row.tier === 'other' ? ` · ${row.ownedCount}/4 보유` : ''}
            </span>
          )}
          {substitution && (
            <span className="warn">
              {' '}
              {name(substitution.from)} → {name(substitution.to)} · 근거: 원 조합 · 참고
            </span>
          )}
          {row.belowFloor.length === 1 && (
            <span className="warn"> · {name(row.belowFloor[0]!)} 깨달음 부족</span>
          )}{' '}
          <Link href={`/compositions/${comp.id}`}>상세</Link>
        </p>
      </div>
      <span className="right">
        <b>{pct(comp.sharePct)}</b>
        <span className="small muted">
          {comp.bucketsCovered}/{comp.bucketTotal}
        </span>
      </span>
    </li>
  );
}

/** `/compositions` 파티 조합 탭: 빈 슬롯 4개 → 즉시 필터 (§4.3, §6 A·B) */
export function CompositionBuilder() {
  const data = gameData();
  const { roster, saved } = useRoster();
  const { wave, setWave } = useDzoneScope();
  const [slots, setSlots] = useState<Slots>(EMPTY);
  const [openSlot, setOpenSlot] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [realm, setRealm] = useState<Realm | ''>('');
  const [exact, setExact] = useState(false);
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [minShare, setMinShare] = useState(false);
  const [drawer, setDrawer] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SLOTS_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;
      if (Array.isArray(parsed) && parsed.length === 4) {
        const next = parsed.map((x) =>
          typeof x === 'string' && data.awakeners.has(x) ? x : null,
        ) as Slots;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage는 마운트 후에만 읽을 수 있다
        setSlots(next);
      }
    } catch {
      // 무시
    }
  }, [data]);

  const update = (next: Slots) => {
    setSlots(next);
    try {
      window.localStorage.setItem(SLOTS_KEY, JSON.stringify(next));
    } catch {
      // 무시
    }
  };

  useEffect(() => {
    if (openSlot !== null) searchRef.current?.focus();
  }, [openSlot]);

  const placed = slots.filter((x): x is string => x !== null);
  const scope = useMemo(() => (wave ? { wave } : {}), [wave]);
  const all = useMemo(() => buildCompositions(data, scope), [data, scope]);
  const candidates = placed.length || ownedOnly ? all : all.slice(0, TOP_N);
  const result = useMemo(
    () =>
      matchCompositions(data, roster, candidates, {
        placed,
        exact,
        ownedOnly,
        rosterSaved: saved,
        ...(minShare ? { minSharePct: 1 } : {}),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- placed는 slots에서 파생
    [data, roster, candidates, slots, exact, ownedOnly, saved, minShare],
  );

  const usageOrder = useMemo(() => {
    const m = new Map<string, number>();
    for (const b of data.aggregate.buckets)
      for (const a of b.awakeners) m.set(a.id, (m.get(a.id) ?? 0) + a.count);
    return m;
  }, [data]);
  const owned = new Set(
    saved ? (roster?.awakeners.filter((a) => a.owned).map((a) => a.id) ?? []) : [],
  );
  const pickList = [...data.awakeners.values()]
    .filter((a) => !realm || a.realm === realm)
    .filter((a) => !query.trim() || a.nameKo.replace(/\s/g, '').includes(query.replace(/\s/g, '')))
    .sort(
      (a, b) =>
        Number(owned.has(b.id)) - Number(owned.has(a.id)) ||
        (usageOrder.get(b.id) ?? 0) - (usageOrder.get(a.id) ?? 0) ||
        a.id.localeCompare(b.id),
    );

  const pick = (id: string) => {
    if (openSlot === null) return;
    const next = [...slots] as Slots;
    next[openSlot] = id;
    update(next);
    const back = openSlot;
    setOpenSlot(null);
    setQuery('');
    requestAnimationFrame(() => slotRefs.current[back]?.focus());
  };
  const reset = () => {
    update(EMPTY);
    setOpenSlot(null);
    setQuery('');
    setRealm('');
    setExact(false);
    setOwnedOnly(false);
    setMinShare(false);
  };
  const closeDrawer = useCallback(() => setDrawer(null), []);

  const rows = result.rows.slice(0, MAX_ROWS);
  const showCards = placed.length === 0 && !ownedOnly && !minShare;
  const max = all[0]?.sharePct ?? 0;

  return (
    <>
      <h1>융재금구 파티 조합</h1>
      <DzoneHeader active="party" wave={wave} onWave={setWave} />

      <section aria-labelledby="builder-title">
        <h2 id="builder-title" className="small muted" style={{ margin: '16px 0 8px' }}>
          빈 슬롯에 각성체를 넣으면 그 각성체가 든 실제 클리어 조합만 바로 남습니다.
        </h2>
        <div className="builder-slots">
          {slots.map((id, i) => {
            const a = id ? data.awakeners.get(id) : undefined;
            return (
              <div key={i}>
                {a ? (
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      ref={(el) => {
                        slotRefs.current[i] = el;
                      }}
                      type="button"
                      className="slot-btn filled"
                      onClick={() => setDrawer(a.id)}
                      aria-label={`슬롯 ${i + 1}: ${a.nameKo}, 장비 보기`}
                    >
                      <RealmDot realm={a.realm} />
                      <span>{a.nameKo}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...slots] as Slots;
                        next[i] = null;
                        update(next);
                      }}
                      aria-label={`슬롯 ${i + 1} 비우기`}
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <button
                    ref={(el) => {
                      slotRefs.current[i] = el;
                    }}
                    type="button"
                    className="slot-btn"
                    aria-expanded={openSlot === i}
                    aria-controls="picker"
                    onClick={() => setOpenSlot(openSlot === i ? null : i)}
                  >
                    <span className="slot-plus" aria-hidden="true">
                      +
                    </span>
                    <span className="small">슬롯 {i + 1}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {openSlot !== null && (
          <div
            id="picker"
            className="picker"
            role="region"
            aria-label={`슬롯 ${openSlot + 1} 각성체 선택`}
          >
            <div className="picker-tools">
              <input
                ref={searchRef}
                type="search"
                placeholder="이름 검색"
                aria-label="각성체 이름 검색"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setOpenSlot(null);
                  if (e.key === 'Enter' && pickList[0] && !placed.includes(pickList[0].id))
                    pick(pickList[0].id);
                }}
              />
              <select
                aria-label="영역 필터"
                value={realm}
                onChange={(e) => setRealm(RealmSchema.safeParse(e.target.value).data ?? '')}
              >
                <option value="">모든 영역</option>
                {RealmSchema.options.map((r) => (
                  <option key={r} value={r}>
                    {REALM_LABEL[r]}
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => setOpenSlot(null)}>
                닫기
              </button>
            </div>
            {!saved && (
              <p className="small muted" style={{ margin: '0 0 8px' }}>
                로스터를 저장하면 보유 각성체가 위에 나옵니다.
              </p>
            )}
            <ul className="picker-grid">
              {pickList.map((a) => (
                <li key={a.id}>
                  <button type="button" disabled={placed.includes(a.id)} onClick={() => pick(a.id)}>
                    <RealmDot realm={a.realm} />
                    <span>{a.nameKo}</span>
                    {owned.has(a.id) && <span className="own">보유</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="toolbar">
          <label>
            <input
              type="checkbox"
              checked={exact}
              disabled={placed.length !== 4}
              onChange={(e) => setExact(e.target.checked)}
            />
            정확히 이 4인만
          </label>
          <label>
            <input
              type="checkbox"
              checked={minShare}
              onChange={(e) => setMinShare(e.target.checked)}
            />
            점유율 1% 이상
          </label>
          <label>
            <input
              type="checkbox"
              checked={ownedOnly}
              onChange={(e) => setOwnedOnly(e.target.checked)}
            />
            내 보유만
          </label>
          <button type="button" onClick={reset}>
            초기화
          </button>
        </div>
        {result.cta && (ownedOnly || placed.length > 0) && (
          <p className="cta">
            {result.cta} · <Link href="/roster">로스터 입력하기</Link>
          </p>
        )}
      </section>

      <section aria-live="polite" aria-labelledby="result-title">
        <h2 id="result-title">
          {placed.length
            ? `이 각성체가 든 조합 ${result.rows.length.toLocaleString('ko-KR')}개`
            : `클리어 조합 점유율 상위 ${Math.min(rows.length, TOP_N)}`}
          {result.rosterApplied && <span className="small muted"> · 내 로스터 기준</span>}
        </h2>
        {rows.length === 0 && (
          <p className="muted">
            조건에 맞는 조합이 집계에 없습니다. 상위 100위 밖 조합은 집계에 없을 수 있습니다.
          </p>
        )}
        {showCards ? (
          <>
            {rows[0] && (
              <CompositionCard comp={rows[0].comp} max={max} variant="hero" onPick={setDrawer} />
            )}
            <div className="grid">
              {rows.slice(1, 3).map((r) => (
                <CompositionCard key={r.comp.id} comp={r.comp} max={max} onPick={setDrawer} />
              ))}
            </div>
            <ol className="plain">
              {rows.slice(3).map((r) => (
                <CompositionRow key={r.comp.id} row={r} onPick={setDrawer} />
              ))}
            </ol>
          </>
        ) : (
          <ol className="plain">
            {rows.map((r) => (
              <CompositionRow key={r.comp.id} row={r} onPick={setDrawer} />
            ))}
          </ol>
        )}
        {result.rows.length > MAX_ROWS && (
          <p className="small muted">
            상위 {MAX_ROWS}개만 보여 줍니다. 슬롯을 더 채우면 좁혀집니다.
          </p>
        )}
      </section>

      <p className="fixed-caption">{fixedCaption(coveragePct(data.aggregate, scope))}</p>
      <p className="small muted">
        스토리 보스 기준 턴 카드는 <Link href="/decks">위기 대응 예시</Link>에 있습니다.
      </p>

      <GearDrawer awakenerId={drawer} onClose={closeDrawer} />
    </>
  );
}
