type SpinnerProps = { className?: string };

export function Spinner({ className = 'size-16' }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label="불러오는 중"
      className={`border-line border-t-brand-strong inline-block animate-spin rounded-full border-[6px] ${className}`}
    />
  );
}

/** 서버 요청 중 화면 전체를 덮어 중복 터치를 막는다. */
export function LoadingOverlay({ message = '처리하고 있어요' }: { message?: string }) {
  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-8 bg-white/80 backdrop-blur-sm">
      <Spinner className="size-24" />
      <p className="text-3xl font-bold">{message}</p>
    </div>
  );
}
