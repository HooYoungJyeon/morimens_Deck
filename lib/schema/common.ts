import { z } from 'zod';

/** 근거 등급 (PRD 6.4, 9.3): 내 기록 / 공개 집계 / 규칙·이론 */
export const EvidenceSchema = z.enum(['verified', 'reference', 'theory']);
export type Evidence = z.infer<typeof EvidenceSchema>;

export const EVIDENCE_LABEL: Record<Evidence, string> = {
  verified: '검증됨',
  reference: '참고',
  theory: '이론',
};

export const ConfidenceSchema = z.enum(['확실', '주의', '실험']);
export type Confidence = z.infer<typeof ConfidenceSchema>;

export const ArcSchema = z.enum(['FADED_LEGACY', 'ASTRAL_REIGN']);
export const RealmSchema = z.enum(['CHAOS', 'AEQUOR', 'ULTRA', 'CARO']);
export const GradeSchema = z.enum(['1', '2', '3', '4', '5', '6', '7']);
export const EnlightenSchema = z.enum(['E0', 'E1', 'E2', 'E3', 'OE', 'AA']);
export type Realm = z.infer<typeof RealmSchema>;
export type Enlighten = z.infer<typeof EnlightenSchema>;

/** 덱 안에서 맡는 역할 */
export const RoleTagSchema = z.enum([
  'main_dps',
  'sub_dps',
  'buffer',
  'debuffer',
  'madness_battery',
  'tank',
  'healer',
  'utility',
]);
export type RoleTag = z.infer<typeof RoleTagSchema>;

export const ROLE_LABEL: Record<RoleTag, string> = {
  main_dps: '주딜러',
  sub_dps: '보조 딜러',
  buffer: '버퍼',
  debuffer: '디버퍼',
  madness_battery: '광기 공급',
  tank: '탱커',
  healer: '힐러',
  utility: '유틸',
};

/** 시너지 태그: 자유 문자열이지만 공백 없는 짧은 키로 제한 */
export const SynergyTagSchema = z.string().regex(/^[a-z0-9_]+$/);

/** 소문자·숫자·하이픈·밑줄로 된 id */
export const IdSchema = z.string().regex(/^[A-Za-z0-9_-]+$/);

/** 근거 출처 (PRD F6): 출처 + 기준 시점 + 표본 수 */
export const SourceRefSchema = z.object({
  id: IdSchema,
  kind: z.enum(['infokr-data', 'infokr-usage', 'community-guide', 'own-rule']),
  title: z.string().min(1),
  url: z.url().optional(),
  license: z.string().min(1),
  retrievedAt: z.iso.date(),
  /** 집계 기간 (예: "75기, 2026-12-08~2026-12-13") */
  period: z.string().optional(),
  /** 표본 수. 건수만 쓴다(승률·사용자 수 금지) */
  sampleSize: z.number().int().nonnegative().optional(),
  note: z.string().optional(),
});
export type SourceRef = z.infer<typeof SourceRefSchema>;

/** 데이터 파일 헤더 (PRD 10.2): source, license, retrievedAt, transformNote */
export const DataMetaSchema = z.object({
  source: z.string().min(1),
  license: z.string().min(1),
  retrievedAt: z.iso.date(),
  transformNote: z.string().min(1),
});
export type DataMeta = z.infer<typeof DataMetaSchema>;

export function dataFile<T extends z.ZodType>(item: T) {
  return z.object({ $meta: DataMetaSchema, items: z.array(item) });
}
