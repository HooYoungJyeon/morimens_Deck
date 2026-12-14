import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCatalog, getGuide, listGuides } from '@/lib/decks';
import { ROLE_LABEL, type EvidencedText } from '@/lib/schema';
import { EvidenceBadge } from '../../EvidenceBadge';
import { TurnCards } from '../../_components/TurnCards';

export function generateStaticParams() {
  return listGuides().map((g) => ({ deckId: g.id }));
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
        <Link href="/decks">← 위기 대응 예시</Link>
      </p>
      <p className="muted small">
        {boss?.nameKo} · {guide.stageIds.map((id) => stages.get(id)?.title).join(' / ')}
      </p>

      {/* ① 3초: 덱 1개 + 승리 플랜 + 확신도 */}
      <section className="card answer">
        <h1>{guide.name}</h1>
        <ul className="mini-slots" aria-label="4인 조합">
          {deck.members.map((m) => (
            <li key={m.awakenerId}>
              <span className="mini-slot">{name(m.awakenerId)}</span>
            </li>
          ))}
        </ul>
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

      {/* ② 30초: 치트시트 / 한 장씩 */}
      <TurnCards cards={guide.playCards} />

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
