import Link from 'next/link';
import { notFound } from 'next/navigation';
import { buildCompositions } from '@/lib/compositions';
import { gameData, topCompositions } from '@/lib/data';
import { CompositionDetail } from '../../_components/CompositionDetail';

/** 상위 15개는 빌드 때 만들고, 나머지 조합은 요청 때 만든다 */
export function generateStaticParams() {
  return topCompositions().items.map((c) => ({ id: c.id }));
}

export default async function CompositionPage({ params }: PageProps<'/compositions/[id]'>) {
  const { id } = await params;
  const all = buildCompositions(gameData());
  const comp = all.find((c) => c.id === id);
  if (!comp) notFound();
  return (
    <>
      <p className="small">
        <Link href="/compositions">← 파티 조합</Link>
      </p>
      <CompositionDetail comp={comp} topShare={all[0]?.sharePct ?? comp.sharePct} />
    </>
  );
}
