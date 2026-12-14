'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { crumbsFor } from './nav';
import { BottomTabs, Sidebar } from './Sidebar';
import { useRoster } from './useRoster';

function RosterChip() {
  const { roster, saved } = useRoster();
  const owned = roster?.awakeners.filter((a) => a.owned).length ?? 0;
  return (
    <Link href="/roster" className="roster-chip">
      {roster === null ? '로스터 확인 중' : saved ? `내 로스터 ${owned}명` : '로스터 미입력'}
    </Link>
  );
}

/** 좌측 사이드바 + 상단 breadcrumb 바 + 콘텐츠 (모바일은 하단 4탭) */
export function AppShell({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  const pathname = usePathname();
  const crumbs = crumbsFor(pathname);
  return (
    <div className="shell">
      <Sidebar />
      <div className="content">
        <header className="topbar">
          <nav aria-label="현재 위치">
            <ol className="crumbs">
              {crumbs.map((c, i) => (
                <li key={c} aria-current={i === crumbs.length - 1 ? 'page' : undefined}>
                  {c}
                </li>
              ))}
            </ol>
          </nav>
          <RosterChip />
        </header>
        <main>{children}</main>
        {footer}
      </div>
      <BottomTabs />
    </div>
  );
}
