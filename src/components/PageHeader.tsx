import { ButtonLink } from './Button';

type PageHeaderProps = {
  title: string;
  /** 뒤로 가기 버튼이 갈 경로. 없으면 버튼을 숨긴다. */
  backHref?: string;
};

/** 화면 상단. "처음으로"를 누르면 메인으로 가고, 세션은 KioskSessionWatcher 가 끝낸다. */
export function PageHeader({ title, backHref }: PageHeaderProps) {
  return (
    <header className="border-line flex h-28 shrink-0 items-center justify-between border-b px-10">
      <div className="w-44">
        {backHref && (
          <ButtonLink href={backHref} variant="neutral" size="md">
            ← 뒤로
          </ButtonLink>
        )}
      </div>
      <h1 className="text-4xl font-black">{title}</h1>
      <div className="flex w-44 justify-end">
        <ButtonLink href="/" variant="neutral" size="md">
          처음으로
        </ButtonLink>
      </div>
    </header>
  );
}
