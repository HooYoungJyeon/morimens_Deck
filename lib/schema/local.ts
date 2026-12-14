import { z } from 'zod';
import { EnlightenSchema, IdSchema } from './common';

/**
 * PRD 6.3 사용자 로컬 데이터. 브라우저 localStorage나 data/local/(gitignore)에만 둔다.
 * 저장소에 커밋하지 않는다.
 */
export const RosterSchema = z.object({
  schemaVersion: z.literal(2),
  updatedAt: z.iso.datetime(),
  awakeners: z.array(
    z.object({
      id: IdSchema,
      owned: z.boolean(),
      enlighten: EnlightenSchema,
      level: z.number().int().positive().optional(),
    }),
  ),
  wheels: z.array(IdSchema),
  covenants: z.array(
    z.object({
      setId: IdSchema,
      owned: z.boolean(),
      completion: z.number().int().min(0).max(6).optional(),
    }),
  ),
  posses: z.array(IdSchema),
});
export type Roster = z.infer<typeof RosterSchema>;

export const SavedPlanSchema = z.object({
  stageId: IdSchema,
  deckId: IdSchema,
  createdAt: z.iso.datetime(),
});
export type SavedPlan = z.infer<typeof SavedPlanSchema>;

export const ROSTER_STORAGE_KEY = 'morimens-deck:roster:v2';
