type PagePlaceholderProps = {
  description: string;
};

/** 화면 퍼블리싱 전까지 쓰는 임시 본문. */
export function PagePlaceholder({ description }: PagePlaceholderProps) {
  return (
    <main className="flex flex-1 items-center justify-center p-10">
      <p className="text-ink-secondary text-3xl font-medium">{description}</p>
    </main>
  );
}
