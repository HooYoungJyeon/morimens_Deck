import { z } from 'zod';
import { DataMetaSchema, GradeSchema, IdSchema } from './common';

/** 공개 실전 집계 스냅샷 (이슈 #3). 건수만 담는다: 승률·사용자 수 없음 */
export const AggregateBucketSchema = z.object({
  wave: z.number().int().min(1).max(5),
  grade: GradeSchema,
  recordCount: z.number().int().nonnegative(),
  awakeners: z.array(z.object({ id: IdSchema, count: z.number().int().nonnegative() })),
  parties: z.array(
    z.object({ members: z.array(IdSchema).length(4), count: z.number().int().nonnegative() }),
  ),
});
export type AggregateBucket = z.infer<typeof AggregateBucketSchema>;

export const AggregateSnapshotSchema = z.object({
  $meta: DataMetaSchema,
  period: z.number().int().positive(),
  since: z.iso.date(),
  until: z.iso.date(),
  recordCount: z.number().int().nonnegative(),
  buckets: z.array(AggregateBucketSchema),
});
export type AggregateSnapshot = z.infer<typeof AggregateSnapshotSchema>;
