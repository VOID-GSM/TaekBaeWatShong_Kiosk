import Link from 'next/link';

import { ButtonLink } from './Button';
import { Icon } from './Icon';

type PageHeaderProps = {
  title: string;
  /** 뒤로 가기 버튼이 갈 경로. 없으면 버튼을 숨긴다. */
  backHref?: string;
  /** 오른쪽 버튼 문구. 기본은 "처음으로" */
  homeLabel?: string;
};

/**
 * 뒤로 가기 + 가운데 제목 헤더 (앱 ScreenHeader). 오른쪽 버튼은 메인으로 가고,
 * 세션은 KioskSessionWatcher 가 끝낸다. 스크롤하면 내용이 비치는 반투명 면이다.
 */
export function PageHeader({ title, backHref, homeLabel = '처음으로' }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-30 grid min-h-16 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 bg-white/78 px-4 py-2 backdrop-blur-md">
      <div>
        {backHref && (
          <Link
            href={backHref}
            aria-label="뒤로 가기"
            className="pressable text-ink active:bg-neutral-soft flex size-12 items-center justify-center rounded-full"
          >
            <Icon name="chevronLeft" className="size-6" />
          </Link>
        )}
      </div>
      <h1 className="text-heading min-w-0 truncate text-center font-bold">{title}</h1>
      <div className="flex justify-end">
        <ButtonLink href="/" variant="neutral" size="m" className="px-4">
          {homeLabel}
        </ButtonLink>
      </div>
    </header>
  );
}
