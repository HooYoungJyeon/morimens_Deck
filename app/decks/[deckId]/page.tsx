import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCatalog, getGuide, listGuides } from '@/lib/decks';
import { PHASE_LABEL, ROLE_LABEL, type EvidencedText } from '@/lib/schema';
import { EvidenceBadge } from '../../EvidenceBadge';

export function generateStaticParams() {
  return listGuides().map((g) => ({ deckId: g.id }));
}

function turnLabel(turn: number | string) {
  return `${turn}턴`;
}

function Notes({ items }: { items: EvidencedText[] }) {
  return (
    <ul>
      {items.map((n) => (
        <li key={n.text}>
          {n.text} <EvidenceBadge evidence={n.evidence} />
        </li>
      ))}
    </ul>
  );
}

export default async function DeckGuidePage({ params }: PageProps<'/decks/[deckId]'>) {
  const { deckId } = await params;
  const guide = getGuide(deckId);
  if (!guide) notFound();
  const { awakeners, wheels, covenants, monsters, stages } = getCatalog();
  const boss = monsters.get(guide.bossId);
  const name = (id: string) => awakeners.get(id)?.nameKo ?? id;
  const { deck } = guide;

  return (
    <>
      <p>
        <Link href="/">← 덱 목록</Link>
      </p>
      <p className="muted small">
        {boss?.nameKo} · {guide.stageIds.map((id) => stages.get(id)?.title).join(' / ')}
      </p>

      {/* ① 3초: 덱 1개 + 승리 플랜 + 확신도 */}
      <section className="card answer">
        <h1>{deck.members.map((m) => name(m.awakenerId)).join(' · ')}</h1>
        <p className="big">{deck.winPlan}</p>
        <p>
          <span className="badge strong">{deck.confidence}</span>{' '}
          {deck.reasonChips.map((chip) => (
            <span key={chip} className="badge">
              {chip}
            </span>
          ))}
        </p>
        {deck.confidence !== '확실' && (
          <p className="warn">이 보스의 실제 클리어 기록이 없는 규칙 기반 덱입니다.</p>
        )}
      </section>

      {/* ② 30초: 치트시트 */}
      <section className="card">
        <h2>치트시트</h2>
        <ol className="cheat">
          {guide.playCards.map((c) => (
            <li key={c.id}>
              <b>{turnLabel(c.turn)}</b> {c.cue} → {c.action}
            </li>
          ))}
        </ol>
        {guide.playCards.some((c) => c.avoid) && (
          <p className="muted small">
            금지:{' '}
            {[...new Set(guide.playCards.flatMap((c) => (c.avoid ? [c.avoid] : [])))].join(' · ')}
          </p>
        )}
      </section>

      <h2>턴 카드</h2>
      <div className="grid">
        {guide.playCards.map((c) => (
          <article key={c.id} className="card turn">
            <p className="muted small">
              {turnLabel(c.turn)} · {PHASE_LABEL[c.phase]} <EvidenceBadge evidence={c.evidence} />
            </p>
            <p className="cue">{c.cue}</p>
            <p className="action">→ {c.action}</p>
            <p className="muted">{c.why}</p>
            {c.fallback && <p className="small">아니면: {c.fallback}</p>}
            {c.avoid && <p className="small warn">✕ {c.avoid}</p>}
          </article>
        ))}
      </div>

      <h2>위기 대응</h2>
      <div className="grid">
        {guide.crisisCards.map((c) => (
          <article key={c.id} className="card turn">
            <p className="cue">{c.symptom}</p>
            <p className="action">→ {c.action}</p>
            {c.recover && <p className="small">안 되면: {c.recover}</p>}
            <EvidenceBadge evidence={c.evidence} />
          </article>
        ))}
      </div>

      {/* ③ 3분: 근거 (접힘) */}
      <details className="card">
        <summary>
          <b>근거 · 장비 · 준비</b>
        </summary>
        <h3>4인 역할과 장비</h3>
        <ul>
          {deck.members.map((m) => (
            <li key={m.awakenerId}>
              <b>{name(m.awakenerId)}</b> ({ROLE_LABEL[m.role]}) — 명륜:{' '}
              {m.wheelIds.map((id) => wheels.get(id)?.nameKo ?? id).join(', ')}
              {m.altWheelIds?.length
                ? ` (대체: ${m.altWheelIds.map((id) => wheels.get(id)?.nameKo ?? id).join(', ')})`
                : ''}
              {' · '}비밀계약: {m.covenantSetId ? covenants.get(m.covenantSetId)?.nameKo : '미정'}
            </li>
          ))}
        </ul>
        <h3>이 덱이 이기는 방식</h3>
        <Notes items={guide.identity} />
        <h3>각자 하는 일</h3>
        <Notes items={guide.roleNotes} />
        <h3>장비 선정</h3>
        <Notes items={guide.gearNotes} />
        <h3>준비 체크리스트</h3>
        <Notes items={guide.checklist} />
        <h3>출처</h3>
        <ul>
          {deck.sources.map((s) => (
            <li key={s.id}>
              {s.url ? <a href={s.url}>{s.title}</a> : s.title} — {s.license}, {s.retrievedAt} 기준
              {s.period ? ` · ${s.period}` : ''}
              {s.sampleSize !== undefined ? ` · ${s.sampleSize.toLocaleString('ko-KR')}건` : ''}
              {s.note ? <span className="muted"> ({s.note})</span> : null}
            </li>
          ))}
        </ul>
        {guide.openQuestions.length > 0 && (
          <>
            <h3>검수 필요</h3>
            <ul>
              {guide.openQuestions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </>
        )}
      </details>
    </>
  );
}
