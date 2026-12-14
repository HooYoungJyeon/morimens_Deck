import { z } from 'zod';
import { DataMetaSchema, GradeSchema, IdSchema } from './common';

/**
 * 융재금구 통용 조합 (이슈 #14 §7.1, P2). 집계 스냅샷에서 생성한다 — 손으로 쓰지 않는다.
 * 점유율 = 버킷(구역×급)마다 `조합 클리어 / 버킷 클리어`를 구해 35개 버킷 산술평균 × 100 (D13).
 */
export const CompositionSchema = z.object({
  /** 정렬된 멤버 id의 kebab (URL용) */
  id: z.string().regex(/^[a-z0-9-]+$/),
  rank: z.number().int().positive(),
  /** comboKey: 정렬된 멤버 id를 `|`로 결합 */
  key: z.string().min(1),
  members: z.array(IdSchema).length(4),
  clears: z.number().int().nonnegative(),
  sharePct: z.number().nonnegative().max(100),
  bucketsCovered: z.number().int().nonnegative(),
  bucketTotal: z.number().int().positive(),
  buckets: z.array(
    z.object({
      wave: z.number().int().min(1).max(5),
      grade: GradeSchema,
      clears: z.number().int().nonnegative(),
      bucketClears: z.number().int().positive(),
    }),
  ),
  /** 승리 플랜 한 줄 (≤40자, 문구 린트) */
  planLine: z.string().min(1),
  /** 같은 4인 조합의 큐레이션 가이드(턴 카드) */
  guideId: z.string().nullable(),
});
export type Composition = z.infer<typeof CompositionSchema>;

export const CompositionWindowSchema = z.object({
  season: z.number().int().positive(),
  since: z.iso.date(),
  until: z.iso.date(),
  clears: z.number().int().nonnegative(),
  buckets: z.number().int().positive(),
});
export type CompositionWindow = z.infer<typeof CompositionWindowSchema>;

export const CompositionFileSchema = z.object({
  $meta: DataMetaSchema,
  window: CompositionWindowSchema,
  /** 버킷마다 상위 100개 조합이 덮는 클리어 비율의 평균(%) — 고정 캡션에 쓴다 */
  coveragePct: z.number().nonnegative().max(100),
  items: z.array(CompositionSchema),
});
export type CompositionFile = z.infer<typeof CompositionFileSchema>;
