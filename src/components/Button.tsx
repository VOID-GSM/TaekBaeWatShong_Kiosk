import Link from 'next/link';
import type { ComponentProps } from 'react';

type Variant = 'primary' | 'dark' | 'neutral' | 'danger';
type Size = 'md' | 'lg' | 'xl';

const base =
  'inline-flex items-center justify-center gap-3 rounded-3xl font-bold transition-colors select-none disabled:pointer-events-none disabled:opacity-40';

const variants: Record<Variant, string> = {
  primary: 'bg-brand text-ink active:bg-brand-strong',
  dark: 'bg-dark text-white active:bg-black',
  neutral: 'bg-neutral-soft text-ink active:bg-line',
  danger: 'bg-danger text-white active:brightness-90',
};

/** 키오스크는 손가락으로 누르므로 가장 작은 버튼도 높이 64px 이상으로 둔다. */
const sizes: Record<Size, string> = {
  md: 'h-16 px-6 text-2xl',
  lg: 'h-24 px-10 text-3xl',
  xl: 'h-32 px-12 text-4xl',
};

type StyleProps = { variant?: Variant; size?: Size; fullWidth?: boolean };

export function buttonClassName({
  variant = 'primary',
  size = 'lg',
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
