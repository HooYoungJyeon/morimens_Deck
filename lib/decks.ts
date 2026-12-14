import { cache } from 'react';
import { validateAll } from '@/lib/guides/load';
import type { DeckGuide } from '@/lib/schema';

/**
 * 화면용 데이터 접근. 빌드 때 data/를 읽어 검증된 가이드만 돌려준다.
 * 검증에 실패한 파일이 있으면 빌드를 멈춘다(npm run validate:guides와 같은 기준).
 */
const load = cache(() => {
  const result = validateAll();
  const broken = result.reports.filter((r) => r.issues.length > 0);
  if (broken.length > 0) {
    throw new Error(`가이드 데이터 검증 실패: ${broken.map((r) => r.file).join(', ')}`);
  }
  return result;
});

const DECK_ID_PATTERN = /^[a-z0-9-]+$/;

export function isValidGuideId(id: string): boolean {
  return DECK_ID_PATTERN.test(id);
}

export function listGuides(): DeckGuide[] {
  return [...load().guides].sort(
    (a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id),
  );
}

export function getGuide(id: string): DeckGuide | undefined {
  if (!isValidGuideId(id)) return undefined;
  return load().guides.find((g) => g.id === id);
}

export function getCatalog() {
  return load().catalog;
}
