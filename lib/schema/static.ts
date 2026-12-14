import { z } from 'zod';
import {
  ArcSchema,
  EnlightenSchema,
  GradeSchema,
  IdSchema,
  RealmSchema,
  RoleTagSchema,
  SynergyTagSchema,
} from './common';

/** PRD 6.1 게임 정적 데이터 */
export const AwakenerSchema = z.object({
  id: IdSchema,
  nameKo: z.string().min(1),
  realm: RealmSchema,
  rarity: z.enum(['UR', 'SSR', 'SR', 'R', 'GENESIS']),
  roles: z.array(RoleTagSchema).min(1),
  synergyTags: z.array(SynergyTagSchema),
  /** 이 아래 투자도면 추천에서 뺀다 */
  viabilityFloor: EnlightenSchema,
  /** 체감이 크게 바뀌는 돌파 단계 */
  breakpoints: z.array(EnlightenSchema),
  signatureWheelIds: z.array(IdSchema),
});
export type Awakener = z.infer<typeof AwakenerSchema>;

export const WheelSchema = z.object({
  id: IdSchema,
  nameKo: z.string().min(1),
  ownerAwakenerId: IdSchema.optional(),
  rarity: z.enum(['SSR', 'SR', 'R']),
  tier: z.enum(['BIS_SSR', 'ALT_SSR', 'BIS_SR', 'GOOD']).optional(),
});
export type Wheel = z.infer<typeof WheelSchema>;

export const CovenantSetSchema = z.object({
  id: IdSchema,
  nameKo: z.string().min(1),
  parts: z.literal(6),
  tags: z.array(z.string()),
});
export type CovenantSet = z.infer<typeof CovenantSetSchema>;

/** 금지 조건·스테이지 효과. 예: 회복 감소, 초한 제한 */
export const StageRuleSchema = z.object({
  key: IdSchema,
  label: z.string().min(1),
  effect: z.string().min(1),
  tags: z.array(z.string()),
});
export type StageRule = z.infer<typeof StageRuleSchema>;

export const StageSchema = z.object({
  id: IdSchema,
  kind: z.enum(['DZONE', 'STORY', 'EVENT']),
  title: z.string().min(1),
  /** 확인 전이면 비워 둔다(추측 금지) */
  arc: ArcSchema.optional(),
  realm: RealmSchema.optional(),
  wave: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).optional(),
  grade: GradeSchema.optional(),
  /** 게임 내 레벨·난이도 표기 (예: "일반 Lv.75") */
  difficultyLabel: z.string().optional(),
  rules: z.array(StageRuleSchema),
  monsterIds: z.array(IdSchema),
});
export type Stage = z.infer<typeof StageSchema>;

/**
 * 대상 선택 화면이 참조하는 최소 묶음. 항상 Stage에서 파생한다(toStageContext).
 * 화면은 Stage 전체가 아니라 이 타입만 받는다.
 */
export type StageContext = Pick<
  Stage,
  'id' | 'kind' | 'title' | 'arc' | 'realm' | 'wave' | 'grade' | 'difficultyLabel' | 'monsterIds'
> & { bannedRuleKeys: string[]; ruleLabels: string[] };

export function toStageContext(stage: Stage): StageContext {
  return {
    id: stage.id,
    kind: stage.kind,
    title: stage.title,
    arc: stage.arc,
    realm: stage.realm,
    wave: stage.wave,
    grade: stage.grade,
    difficultyLabel: stage.difficultyLabel,
    monsterIds: stage.monsterIds,
    bannedRuleKeys: stage.rules.filter((r) => r.tags.includes('ban')).map((r) => r.key),
    ruleLabels: stage.rules.map((r) => r.label),
  };
}
