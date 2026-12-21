import Link from 'next/link';
import type { ComponentProps } from 'react';

/**
 * 앱(APP shared/ui/button)과 같은 버튼.
 * dark: 주 버튼 · brand: 브랜드 단색 · neutral: 연한 회색 보조 · outline: 흰 배경 + 테두리 · dangerSoft: 연한 빨강
 */
type Variant = 'dark' | 'brand' | 'neutral' | 'outline' | 'dangerSoft';
/** l: 높이 56 · m: 높이 40 · xl: 키오스크 화면의 큰 실행 버튼 */
type Size = 'm' | 'l' | 'xl';

const base =
  'pressable inline-flex shrink-0 items-center justify-center gap-3 font-semibold select-none disabled:pointer-events-none disabled:opacity-60';

const variants: Record<Variant, string> = {
  dark: 'bg-dark text-white shadow-card',
  brand: 'bg-brand text-ink',
  neutral: 'bg-neutral-soft text-ink-secondary',
  outline: 'border border-line bg-white text-ink',
  dangerSoft: 'bg-danger-soft text-danger',
};

const sizes: Record<Size, string> = {
  m: 'h-11 rounded-md px-6 text-body',
  l: 'h-14 rounded-lg px-4 text-body-lg',
  xl: 'h-18 rounded-lg px-6 text-heading',
};

type StyleProps = { variant?: Variant; size?: Size; fullWidth?: boolean };

export function buttonClassName({
  variant = 'dark',
  size = 'l',
  fullWidth,
  className,
}: StyleProps & { className?: string }) {
  return [base, variants[variant], sizes[size], fullWidth && 'w-full', className]
    .filter(Boolean)
    .join(' ');
}

export function Button({
  variant,
  size,
  fullWidth,
  className,
  type = 'button',
  ...props
}: StyleProps & ComponentProps<'button'>) {
  return (
    <button
      type={type}
      className={buttonClassName({ variant, size, fullWidth, className })}
      {...props}
    />
  );
}

export function ButtonLink({
  variant,
  size,
  fullWidth,
  className,
  ...props
}: StyleProps & ComponentProps<typeof Link>) {
  return <Link className={buttonClassName({ variant, size, fullWidth, className })} {...props} />;
}
