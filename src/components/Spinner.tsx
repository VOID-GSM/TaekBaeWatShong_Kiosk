type SpinnerProps = { className?: string };

export function Spinner({ className = 'size-12' }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label="불러오는 중"
      className={`border-line border-t-brand-strong inline-block animate-spin rounded-full border-4 ${className}`}
    />
  );
}
