import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'PolicySync Prototype',
  description: '게임 정책 충돌 분석 프로토타입'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
