import Image from 'next/image';
import Link from 'next/link';

import { Icon, type IconName } from '@/components/Icon';
import { Mascot } from '@/components/Mascot';

const actions: {
  href: string;
  who: string;
  title: string;
  description: string;
  icon: IconName;
  iconClass: string;
}[] = [
  {
    href: '/driver/scan',
    who: '택배 기사님',
    title: '택배 등록',
    description: 'QR 카드를 찍고 택배를 맡겨요',
    icon: 'packagePlus',
    iconClass: 'bg-brand-gradient shadow-glow text-ink',
  },
  {
    href: '/student/scan',
    who: '학생',
    title: '택배 회수',
    description: '앱의 수령 QR을 찍고 택배를 가져가요',
    icon: 'scanBarcode',
    iconClass: 'bg-dark text-white',
  },
];

export default function HomePage() {
  return (
    <main className="bg-glow wide:grid wide:grid-cols-[1fr_1.1fr] wide:items-center wide:gap-16 wide:px-16 wide:py-8 flex flex-1 flex-col gap-10 px-5 pt-10 pb-8">
      <section className="flex flex-col items-center gap-6 text-center">
        <Image
          src="/logo-mark.svg"
          alt="택배왔숑"
          width={130}
          height={130}
          priority
          className="rounded-logo size-16 shadow-[0_8px_20px_-3px_rgb(242_163_90/0.28)]"
        />
        <Mascot
          pose="box"
          priority
          className="wide:w-[min(22.5rem,42dvh)] motion-safe:animate-float w-55"
        />
        <div className="flex flex-col gap-2">
          <h1 className="text-display font-bold">택배왔숑 키오스크</h1>
          <p className="text-body-lg text-ink-secondary">할 일을 골라 주세요</p>
        </div>
      </section>

      <nav aria-label="할 일" className="flex flex-col gap-4">
        {actions.map(({ href, who, title, description, icon, iconClass }) => (
          <Link
            key={href}
            href={href}
            className="pressable shadow-card wide:min-h-48 wide:p-8 flex min-h-28 items-center gap-5 rounded-2xl bg-white p-5"
          >
            <span
              className={`wide:size-24 flex size-16 shrink-0 items-center justify-center rounded-full ${iconClass}`}
            >
              <Icon name={icon} className="wide:size-11 size-8" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-body text-ink-secondary font-semibold">{who}</span>
              <span className="text-title font-bold">{title}</span>
              <span className="text-body text-ink-secondary">{description}</span>
            </span>
            <Icon name="chevronRight" className="text-ink-tertiary size-7" />
          </Link>
        ))}
      </nav>
    </main>
  );
}
