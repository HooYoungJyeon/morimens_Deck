// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOTTOM_TABS, SIDEBAR, crumbsFor, isActive } from '@/app/_components/nav';

let pathname = '/';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

afterEach(cleanup);

describe('셸 내비 (이슈 #14 §4.1)', () => {
  it('활성 판정: /는 정확히, 나머지는 하위 경로 포함', () => {
    expect(isActive('/', '/')).toBe(true);
    expect(isActive('/compositions', '/')).toBe(false);
    expect(isActive('/compositions/abc', '/compositions')).toBe(true);
  });

  it('하단 4탭은 1군 조합·덱 추천·내 로스터·전투 중', () => {
    expect(BOTTOM_TABS.map((t) => t.label)).toEqual([
      '1군 조합',
      '덱 추천',
      '내 로스터',
      '전투 중',
    ]);
  });

  it('사이드바에 전투 중은 부가로 표기되고, 같은 경로가 두 번 나오지 않는다', () => {
    const items = SIDEBAR.flatMap((g) => g.items);
    expect(items.find((i) => i.href === '/live')?.tag).toBe('부가');
    expect(new Set(items.map((i) => i.href)).size).toBe(items.length);
  });

  it('breadcrumb', () => {
    expect(crumbsFor('/')).toEqual(['융재금구', '통계 요약']);
    expect(crumbsFor('/compositions/x')).toEqual(['융재금구', '파티 조합', '조합 상세']);
  });

  it('현재 위치 항목 하나에만 aria-current="page"', async () => {
    pathname = '/compositions/miryam-murphy-fauxborn-tulu-tulu-godking';
    const { Sidebar } = await import('@/app/_components/Sidebar');
    render(<Sidebar />);
    const current = screen
      .getAllByRole('link')
      .filter((a) => a.getAttribute('aria-current') === 'page');
    expect(current.map((a) => a.textContent)).toEqual(['파티 조합']);
  });
});
