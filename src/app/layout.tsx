import './globals.css';

import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';

import { KioskSessionWatcher } from '@/components/KioskSessionWatcher';

import { Providers } from './providers';

/** 앱과 같은 Pretendard (v1.3.9, SIL OFL 1.1 — fonts/Pretendard-OFL.txt). 앱 타이포에서 쓰는 굵기만 넣는다. */
const pretendard = localFont({
  variable: '--font-pretendard',
  display: 'swap',
  src: [
    { path: './fonts/Pretendard-Regular.otf', weight: '400' },
    { path: './fonts/Pretendard-SemiBold.otf', weight: '600' },
    { path: './fonts/Pretendard-Bold.otf', weight: '700' },
  ],
});

export const metadata: Metadata = {
  title: '택배왔숑 키오스크',
  description: '택배 등록과 회수를 위한 택배왔숑 키오스크',
  icons: { icon: '/logo-mark.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#ffffff',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className={`${pretendard.variable} antialiased`}>
      {/* 넓은 가로 화면에서는 한 화면에 고정하고, 좁은 화면에서는 세로로 스크롤한다. */}
      <body className="wide:h-dvh wide:overflow-hidden flex min-h-dvh flex-col">
        <Providers>
          {children}
          <KioskSessionWatcher />
        </Providers>
      </body>
    </html>
  );
}
