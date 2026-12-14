'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BOTTOM_TABS, SIDEBAR, isActive } from './nav';

export function Sidebar() {
  const pathname = usePathname();
  return (
    <nav className="sidebar" aria-label="주 메뉴">
      <Link href="/" className="brand">
        망각전야 덱 운용 가이드
      </Link>
      {SIDEBAR.map((group, i) => (
        <div key={group.label ?? i}>
          {group.label && <p className="side-group">{group.label}</p>}
          <ul className="side-list">
            {group.items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="side-link"
                  aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                >
                  {item.label}
                  {item.tag && <span className="tag">{item.tag}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function BottomTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="하단 메뉴">
      <ul className="bottom-tabs">
        {BOTTOM_TABS.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isActive(pathname, item.href) ? 'page' : undefined}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
