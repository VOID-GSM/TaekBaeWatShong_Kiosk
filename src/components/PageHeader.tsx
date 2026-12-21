import Link from 'next/link';

type PageHeaderProps = {
  title: string;
  /** 뒤로 가기 버튼이 갈 경로. 없으면 버튼을 숨긴다. */
  backHref?: string;
};

export function PageHeader({ title, backHref }: PageHeaderProps) {
  return (
    <header className="border-line flex h-28 shrink-0 items-center justify-between border-b px-10">
      <div className="w-40">
        {backHref && (
          <Link
            href={backHref}
            className="bg-neutral-soft active:bg-line inline-flex h-16 items-center rounded-2xl px-6 text-2xl font-bold"
          >
            ← 뒤로
          </Link>
        )}
      </div>
      <h1 className="text-4xl font-black">{title}</h1>
      <div className="flex w-40 justify-end">
        <Link
          href="/"
          className="bg-neutral-soft active:bg-line inline-flex h-16 items-center rounded-2xl px-6 text-2xl font-bold"
        >
          처음으로
        </Link>
      </div>
    </header>
  );
}
