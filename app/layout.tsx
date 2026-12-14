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
            <nav className="nav">
              <Link href="/plan">덱 추천</Link>
              <Link href="/live">전투 중</Link>
              <Link href="/roster">내 로스터</Link>
              <Link href="/">가이드</Link>
            </nav>
          </header>
          {children}
        </main>
        <footer>
          <p>
            Morimens.Info.kr 기여자가 작성한 《망각전야》 커뮤니티 데이터·콘텐츠를 포함합니다:{' '}
            <a href="https://github.com/Morimenz-kr/Morimens.Info.kr">
              https://github.com/Morimenz-kr/Morimens.Info.kr
            </a>{' '}
            (CC BY-NC-SA 4.0, 변경됨). 비상업 팬 프로젝트입니다.
          </p>
          <p>망각전야 관련 명칭·아트·콘텐츠의 권리는 Qookka Games에 있습니다.</p>
        </footer>
      </body>
    </html>
  );
}
