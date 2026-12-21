import type { ComponentProps } from 'react';

type CardProps = ComponentProps<'section'> & {
  /** xl: 큰 카드, lg: 목록 행 (앱 Card 와 같다) */
  rounded?: 'lg' | 'xl';
};

/** 흰 배경 + 옅은 그림자 카드 틀. 앱(APP shared/ui/card)과 같다. */
export function Card({ rounded = 'xl', className = '', ...props }: CardProps) {
  return (
    <section
      className={`shadow-card bg-white p-5 ${rounded === 'xl' ? 'rounded-xl' : 'rounded-lg'} ${className}`}
      {...props}
    />
  );
}
