import { z } from 'zod';
import { DataMetaSchema, IdSchema } from './common';

/** PRD 6.2 보스·몬스터 패턴 */
export const IntentKindSchema = z.enum([
  'ATTACK',
  'ATTACK_MULTI',
  'DEFEND',
  'BUFF',
  'DEBUFF',
  'HEAL',
  'SPECIAL',
  'UNKNOWN',
]);
export type IntentKind = z.infer<typeof IntentKindSchema>;

export const ThreatTagSchema = z.enum([
  'multi_hit',
  'bleed',
  'poison',
  'heal',
  'summon',
  'reflect',
  'execute',
  'shield',
  'buff_strip',
  'phase_shift',
]);
export type ThreatTag = z.infer<typeof ThreatTagSchema>;

export const CounterTagSchema = z.enum([
  'cleanse',
  'shield',
  'burst',
  'sustain',
  'aoe',
  'single_target',
  'control',
  'debuff_immune',
]);
export type CounterTag = z.infer<typeof CounterTagSchema>;

const CycleStepSchema = z.object({
  ord: z.number().int().positive(),
  /** 구간 이름: opening / phase1 / phase2 등 */
  phase: z.string().min(1),
  intent: IntentKindSchema,
  skillId: z.string().optional(),
  skillNameKo: z.string().optional(),
  note: z.string().optional(),
});

export const MonsterPatternSchema = z.object({
  id: IdSchema,
  nameKo: z.string().min(1),
  monsterTid: z.number().int().optional(),
  hpBars: z
    .array(
      z.object({
        index: z.number().int().positive(),
        hpMultiplier: z.number().positive(),
        note: z.string().optional(),
      }),
    )
    .min(1),
  cycle: z.array(CycleStepSchema).min(1),
  conditional: z.array(
    z.object({
      ifState: z.string().min(1),
      replaceWith: z.string().min(1),
      sourceSkillId: z.string(),
    }),
  ),
  /** 게임 화면에서 눈으로 확인하는 기믹 요약(카드 cue의 재료) */
  mechanics: z.array(
    z.object({
      key: IdSchema,
      nameKo: z.string().min(1),
      /** 화면에서 보이는 신호 */
      visibleCue: z.string().min(1),
      /** 우리 말로 다시 쓴 한 줄 요약 */
      summary: z.string().min(1),
    }),
  ),
  threats: z.array(ThreatTagSchema).min(1),
  counters: z.array(CounterTagSchema).min(1),
  /** 원본 테이블/문서 근거 */
  sourceRef: z.string().min(1),
});
export type MonsterPattern = z.infer<typeof MonsterPatternSchema>;

export const MonsterFileSchema = z.object({ $meta: DataMetaSchema, pattern: MonsterPatternSchema });
