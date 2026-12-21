import './globals.css';

import type { Metadata, Viewport } from 'next';
import { Jua, Noto_Sans_KR } from 'next/font/google';

import { KioskSessionWatcher } from '@/components/KioskSessionWatcher';

import { Providers } from './providers';

const notoSansKr = Noto_Sans_KR({
  variable: '--font-noto-sans-kr',
  subsets: ['latin'],
  weight: ['400', '500', '700', '900'],
});

/** 로고처럼 둥근 글꼴. 큰 제목과 보관 구역 글자에만 쓴다. */
const jua = Jua({
  variable: '--font-jua',
  subsets: ['latin'],
  weight: '400',
});

export const metadata: Metadata = {
  title: '택배왔숑 키오스크',
  description: '택배 등록과 회수를 위한 택배왔숑 키오스크',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} ${jua.variable} h-full antialiased`}>
      <body className="flex h-dvh flex-col overflow-hidden font-sans">
        <Providers>
          {children}
          <KioskSessionWatcher />
        </Providers>
      </body>
    </html>
  );
}
