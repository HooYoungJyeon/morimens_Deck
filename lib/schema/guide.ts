import { z } from 'zod';
import { DataMetaSchema, EvidenceSchema, IdSchema } from './common';
import { DeckCandidateSchema, PlayCardSchema } from './output';

/** 근거 등급이 붙은 짧은 문장. 등급 없는 문장은 만들 수 없다. */
export const EvidencedTextSchema = z.object({
  text: z.string().min(1),
  evidence: EvidenceSchema,
  sourceIds: z.array(IdSchema).optional(),
});
export type EvidencedText = z.infer<typeof EvidencedTextSchema>;

/** 위기 대응 카드 (PRD F5): 증상(눈으로 확인) → 즉시 행동 → 실패 시 복구 */
export const CrisisCardSchema = z.object({
  id: IdSchema,
  symptom: z.string().min(1),
  action: z.string().min(1),
  recover: z.string().min(1).optional(),
  evidence: EvidenceSchema,
  sourceIds: z.array(IdSchema).optional(),
});
export type CrisisCard = z.infer<typeof CrisisCardSchema>;

/**
 * 손으로 쓰는 덱 가이드 1벌 = 덱(엔진 출력과 같은 모양, 점수 제외) + 대상 + 카드.
 * 엔진(이슈 #3)이 만든 DeckCandidate도 같은 deck 필드에 들어갈 수 있게 맞춘다.
 */
export const DeckGuideSchema = z.object({
  $meta: DataMetaSchema,
  id: IdSchema,
  name: z.string().min(1),
  version: z.string().regex(/^\d+\.\d+$/),
  updatedAt: z.iso.date(),
  stageIds: z.array(IdSchema).min(1),
  bossId: IdSchema,
  deck: DeckCandidateSchema.omit({ score: true, scoreParts: true }),
  /** 이 덱이 이기는 방식, 3문장 이내 */
  identity: z.array(EvidencedTextSchema).min(1).max(3),
  /** 4인 각각 하는 일 */
  roleNotes: z.array(EvidencedTextSchema.extend({ awakenerId: IdSchema })).length(4),
  /** 명륜·비밀계약·포세 선정 이유 */
  gearNotes: z.array(EvidencedTextSchema).min(1),
  /** 시작 전 준비물(투자·장비 하한) */
  checklist: z.array(EvidencedTextSchema).min(1),
  playCards: z.array(PlayCardSchema).min(1),
  crisisCards: z.array(CrisisCardSchema).min(2).max(5),
  /** 소유자 검수가 필요한 빈칸 */
  openQuestions: z.array(z.string()).default([]),
});
export type DeckGuide = z.infer<typeof DeckGuideSchema>;
