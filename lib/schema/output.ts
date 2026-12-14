import { z } from 'zod';
import {
  ConfidenceSchema,
  EvidenceSchema,
  IdSchema,
  RoleTagSchema,
  SourceRefSchema,
} from './common';
import { IntentKindSchema } from './monster';

/** PRD 6.4 산출물 */

export const DeckMemberSchema = z.object({
  awakenerId: IdSchema,
  role: RoleTagSchema,
  /** 1순위 명륜(최대 2). 엔진 출력은 정보가 없으면 비어 있을 수 있다. 가이드는 1개 이상(참조 검사) */
  wheelIds: z.array(IdSchema).max(2),
  /** 명륜 대체 후보 */
  altWheelIds: z.array(IdSchema).optional(),
  covenantSetId: IdSchema.optional(),
  /** 이 자리를 대신할 수 있는 각성체 */
  altIds: z.array(IdSchema).optional(),
});
export type DeckMember = z.infer<typeof DeckMemberSchema>;

export const DeckCandidateSchema = z.object({
  deckId: IdSchema,
  members: z.array(DeckMemberSchema).length(4),
  posseId: IdSchema.optional(),
  /** ≤ 40자, 한 줄 승리 플랜 */
  winPlan: z.string().min(1),
  /** 정확히 3개, 각 ≤ 12자 (린트 4) */
  reasonChips: z.array(z.string()),
  confidence: ConfidenceSchema,
  evidence: EvidenceSchema,
  sources: z.array(SourceRefSchema),
  /** 0~1, 내부용(화면 표시 금지) */
  score: z.number().min(0).max(1),
  scoreParts: z.record(z.string(), z.number()),
});
export type DeckCandidate = z.infer<typeof DeckCandidateSchema>;

export const PhaseSchema = z.enum(['opening', 'develop', 'peak', 'closing']);
export type Phase = z.infer<typeof PhaseSchema>;

export const PHASE_LABEL: Record<Phase, string> = {
  opening: '오프닝',
  develop: '전개',
  peak: '정점',
  closing: '마무리',
};

/** 턴 범위 표기: 1, 2, "3~4", "7~" */
export const TurnSchema = z.union([z.number().int().positive(), z.string().regex(/^\d+(~\d*)?$/)]);

export const PlayCardSchema = z.object({
  id: IdSchema,
  turn: TurnSchema,
  phase: PhaseSchema,
  /** ≤ 20자, 화면에서 보이는 것 */
  cue: z.string().min(1),
  /** ≤ 20자, 누가 무엇을 하나만 */
  action: z.string().min(1),
  /** ≤ 12자 태그 */
  why: z.string().min(1),
  /** cue가 다를 때 (= else), ≤ 20자 */
  fallback: z.string().min(1).optional(),
  /** 이 턴 금지 행동 1개 */
  avoid: z.string().min(1).optional(),
  evidence: EvidenceSchema,
  sourceIds: z.array(IdSchema).optional(),
});
export type PlayCard = z.infer<typeof PlayCardSchema>;

/** 7.4 실시간 어드바이저 입력 (손입력, 저장하지 않음) */
export const LiveTurnStateSchema = z.object({
  turn: z.number().int().positive(),
  energy: z.number().int().nonnegative(),
  handCardIds: z.array(IdSchema).min(1).max(10),
  enemyIntent: IntentKindSchema,
  bossHpBand: z.enum(['GT50', 'LE50']),
  stacks: z.record(z.string(), z.number().int().nonnegative()).optional(),
});
export type LiveTurnState = z.infer<typeof LiveTurnStateSchema>;

export const LiveRecommendationSchema = z.object({
  cardId: IdSchema,
  /** 0~100 정수. 합 = 100. 승률 아님 */
  weightPct: z.number().int().min(0).max(100),
  /** 1부터. 화면에는 1순위만 크게, 3순위까지 보인다 */
  rank: z.number().int().positive(),
  reasonChips: z.array(z.string()).max(3),
  avoid: z.string().optional(),
  evidence: EvidenceSchema,
});
export type LiveRecommendation = z.infer<typeof LiveRecommendationSchema>;

/** 7.4.1 고정 캡션 (린트 8, M7에서 화면에 강제) */
export const LIVE_CAPTION = '행동 비중 (승률 아님 · 규칙 점수 기준)';
