import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: '망각전야 덱 운용 가이드',
  description:
    '캐릭터·명륜·비밀계약·턴별 운용 순서를 담은 망각전야 덱별 운용 가이드 (비공식 팬메이드)',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <main>
          <header>
            <Link href="/">
              <strong>망각전야 덱 운용 가이드</strong>
            </Link>
          </header>
          {children}
        </main>
        <footer>
          비공식 팬메이드 프로젝트입니다. 망각전야 관련 명칭·아트·콘텐츠의 권리는 Qookka Games에
          있습니다.
        </footer>
      </body>
    </html>
  );
}
