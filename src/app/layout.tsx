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
  description: '택배 회수를 위한 택배왔숑 키오스크',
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
      {/* 키오스크라서 어떤 화면 크기든 한 화면에 고정한다. 각 화면이 남는 높이를 카메라·키패드에 나눠 준다. */}
      <body className="flex h-dvh flex-col overflow-hidden">
        <Providers>
          {children}
          <KioskSessionWatcher />
        </Providers>
      </body>
    </html>
  );
}
