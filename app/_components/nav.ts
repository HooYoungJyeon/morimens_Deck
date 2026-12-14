/** 사이드바·하단 탭·breadcrumb가 같은 표를 쓴다 (이슈 #14 §4.1) */
export interface NavItem {
  href: string;
  label: string;
  tag?: string;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

export const SIDEBAR: NavGroup[] = [
  { items: [{ href: '/', label: '통계 요약' }] },
  {
    label: '각성체 · 장비',
    items: [
      { href: '/characters', label: '각성체 (Best 세팅)' },
      { href: '/gear', label: '명륜·계약' },
    ],
  },
  {
    label: '융재금구',
    items: [
      { href: '/compositions', label: '파티 조합' },
      { href: '/plan', label: '덱 추천' },
      { href: '/decks', label: '위기 대응 예시' },
    ],
  },
  { label: '내 정보', items: [{ href: '/roster', label: '내 로스터' }] },
  { label: '부가', items: [{ href: '/live', label: '전투 중', tag: '부가' }] },
];

/** 900px 이하 하단 4탭 */
export const BOTTOM_TABS: NavItem[] = [
  { href: '/compositions', label: '1군 조합' },
  { href: '/plan', label: '덱 추천' },
  { href: '/roster', label: '내 로스터' },
  { href: '/live', label: '전투 중' },
];

/** 현재 경로가 이 항목인가: '/'는 정확히, 나머지는 하위 경로 포함 */
export function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function crumbsFor(pathname: string): string[] {
  if (pathname === '/') return ['융재금구', '통계 요약'];
  if (pathname === '/compositions') return ['융재금구', '파티 조합'];
  if (pathname.startsWith('/compositions/')) return ['융재금구', '파티 조합', '조합 상세'];
  if (pathname.startsWith('/plan')) return ['융재금구', '덱 추천'];
  if (pathname === '/decks') return ['융재금구', '위기 대응 예시'];
  if (pathname.startsWith('/decks/')) return ['융재금구', '위기 대응 예시', '턴 카드'];
  if (pathname.startsWith('/characters')) return ['각성체 (Best 세팅)'];
  if (pathname.startsWith('/gear')) return ['명륜·계약'];
  if (pathname.startsWith('/roster')) return ['내 로스터'];
  if (pathname.startsWith('/live')) return ['부가', '전투 중'];
  return [];
}
