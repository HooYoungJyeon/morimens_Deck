import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

/** .gitignore가 게임 아트·생성 데이터·개인 기록을 실제로 막는지 확인 (PRD 7.1, 12.2). */
const MUST_IGNORE = [
  'public/assets/awakeners/sample.png',
  'db/generated/characters.json',
  'data/local/records.json',
  'records/local/2026-12-14.json',
  'data/my-roster.personal.json',
  'wheels_current.json',
  '.env.local',
];

const MUST_TRACK = [
  'data/guides/mountain-parasite-tulu.json',
  'data/catalog/awakeners.json',
  'docs/PRD.md',
  'lib/decks.ts',
];

function isIgnored(path: string): boolean {
  try {
    execFileSync('git', ['check-ignore', '--no-index', '-q', path]);
    return true;
  } catch {
    return false;
  }
}

describe('.gitignore', () => {
  it.each(MUST_IGNORE)('%s 는 무시된다', (path) => {
    expect(isIgnored(path)).toBe(true);
  });

  it.each(MUST_TRACK)('%s 는 추적된다', (path) => {
    expect(isIgnored(path)).toBe(false);
  });
});
