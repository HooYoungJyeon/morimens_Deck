import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AppShell } from './_components/AppShell';
import './globals.css';

export const metadata: Metadata = {
  title: '망각전야 덱 운용 가이드',
  description:
    '융재금구 실제 클리어 기반 캐릭터 사용률·파티 조합 점유율과 조합별 세팅·운용 순서 (비공식 팬메이드)',
};

function Footer() {
  return (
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
  );
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <AppShell footer={<Footer />}>{children}</AppShell>
      </body>
    </html>
  );
}
