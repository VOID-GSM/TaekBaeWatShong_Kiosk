import type { ReactNode } from 'react';

import { ButtonLink } from './Button';

type PageHeaderProps = {
  title: string;
  /** 뒤로 가기 버튼이 갈 경로. 없으면 버튼을 숨긴다. */
  backHref?: string;
  /** 오른쪽 버튼 문구. 기본은 "처음으로" */
  homeLabel?: string;
  /** 제목 아래 작은 정보 (예: 인증된 기사님 이름) */
  subtitle?: ReactNode;
};

/** 화면 상단. 오른쪽 버튼은 메인으로 가고, 세션은 KioskSessionWatcher 가 끝낸다. */
export function PageHeader({ title, backHref, homeLabel = '처음으로', subtitle }: PageHeaderProps) {
  return (
    <header className="border-line grid h-28 shrink-0 grid-cols-[13rem_1fr_13rem] items-center border-b px-10">
      <div>
        {backHref && (
          <ButtonLink href={backHref} variant="neutral" size="md">
            ← 뒤로
          </ButtonLink>
        )}
      </div>
      <div className="flex flex-col items-center gap-1">
        <h1 className="font-display text-5xl">{title}</h1>
        {subtitle && <p className="text-ink-secondary text-xl font-medium">{subtitle}</p>}
      </div>
      <div className="flex justify-end">
        <ButtonLink href="/" variant="neutral" size="md">
          {homeLabel}
        </ButtonLink>
      </div>
    </header>
  );
}
