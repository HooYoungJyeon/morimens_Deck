'use client';

import { useEffect, useRef } from 'react';
import { gameData } from '@/lib/data';
import { gearFor } from '@/lib/gear';
import { ROLE_LABEL, type DeckGuide } from '@/lib/schema';
import { GearBadge, Pending } from './GearBadges';
import { RealmBadge } from './RealmBadge';

/**
 * 장비·스탯 드로어 (§4.3-5): 데스크톱 우측 / 모바일 바텀시트.
 * 닫아도 부모의 슬롯 상태는 그대로 둔다(드로어는 표시만 한다).
 */
export function GearDrawer({
  awakenerId,
  guide,
  onClose,
}: {
  awakenerId: string | null;
  guide?: DeckGuide;
  onClose: () => void;
}) {
  const data = gameData();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!awakenerId) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      opener?.focus?.();
    };
  }, [awakenerId, onClose]);

  if (!awakenerId) return null;
  const a = data.awakeners.get(awakenerId);
  if (!a) return null;
  const gear = gearFor(data, awakenerId, guide);
  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div className="card-head">
          <h2 id="drawer-title">{a.nameKo}</h2>
          <button ref={closeRef} type="button" onClick={onClose}>
            닫기
          </button>
        </div>
        <p>
          <RealmBadge realm={a.realm} />{' '}
          {a.roles.map((r) => (
            <span key={r} className="badge">
              {ROLE_LABEL[r]}
            </span>
          ))}
          {a.rolesAuto && <span className="small muted"> 역할 자동 추정</span>}
        </p>
        <dl>
          <dt>명륜 ①</dt>
          <dd>{gear.wheels[0] ? <GearBadge value={gear.wheels[0]} /> : <Pending />}</dd>
          <dt>명륜 ②</dt>
          <dd>{gear.wheels[1] ? <GearBadge value={gear.wheels[1]} /> : <Pending />}</dd>
          {gear.altWheels.length > 0 && (
            <>
              <dt>대체 명륜</dt>
              <dd>
                {gear.altWheels.map((w) => (
                  <GearBadge key={w.label} value={w} />
                ))}
              </dd>
            </>
          )}
          <dt>비밀계약</dt>
          <dd>{gear.covenant ? <GearBadge value={gear.covenant} /> : <Pending />}</dd>
          <dt>포세</dt>
          <dd>
            <Pending />
          </dd>
          <dt>부옵</dt>
          <dd>
            <Pending />
          </dd>
        </dl>
        <details>
          <summary className="small">값의 출처</summary>
          <p className="small muted">
            {gear.basis === 'guide'
              ? `이 조합의 큐레이션 가이드 「${guide?.name}」 값입니다. 가이드 근거 등급을 따릅니다.`
              : gear.basis === 'catalog'
                ? '전용 명륜은 Info.kr 명륜 목록의 소유 각성체 표기입니다(추천 세팅이 아님).'
                : '아직 이 각성체의 세팅 데이터가 없습니다.'}{' '}
            포세·부옵과 각성체별 Best 세팅은 P1(캐릭터 세팅 데이터)에서 채웁니다.
          </p>
        </details>
      </aside>
    </>
  );
}
