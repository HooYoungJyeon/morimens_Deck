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
  /** 게임 내부 tid (집계 매핑용) */
  clientId: z.number().int().optional(),
  /** true면 역할을 자동 추정한 값(손검수 전) */
  rolesAuto: z.boolean().optional(),
  /** 같은 그룹끼리는 한 덱에 같이 넣을 수 없다 */
  exclusiveGroup: z.string().optional(),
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

/** 손입력 % 어드바이저가 쓰는 카드 태그 */
export const CardTagSchema = z.enum([
  'attack',
  'multi_hit',
  'shield',
  'buff',
  'madness',
  'draw',
  'energy',
  'debuff',
  'heal',
  'pierce',
  'aoe',
  'cleanse',
]);
export type CardTag = z.infer<typeof CardTagSchema>;

export const CardSchema = z.object({
  id: IdSchema,
  ownerId: IdSchema,
  nameKo: z.string().min(1),
  kind: z.enum(['command', 'exalt', 'burst']),
  /** 산출력 비용. 광기 폭발은 null, X 비용은 'X' */
  cost: z.union([z.number().int().nonnegative(), z.literal('X')]).nullable(),
  tags: z.array(CardTagSchema),
  tagsAuto: z.boolean().optional(),
});
export type Card = z.infer<typeof CardSchema>;
