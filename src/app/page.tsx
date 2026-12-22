import Link from 'next/link';

import { Icon } from '@/components/Icon';
import { Mascot } from '@/components/Mascot';

import { HomeVoice } from './_components/HomeVoice';

/**
 * 메인 화면. 키오스크가 하는 일은 택배 회수 하나라서, 화면 전체를 한 장의 밝은 귤색 그라데이션 위에 놓은
 * 시작 화면으로 만든다. 안내 → 마스코트 → 시작 버튼 순서이고,
 * 넓은 가로 화면에서는 왼쪽에 안내·버튼, 오른쪽에 마스코트를 둔다.
 */
export default function HomePage() {
  return (
    <main className="wide:grid wide:grid-cols-[1fr_1fr] wide:items-center wide:gap-14 wide:px-16 wide:py-12 flex min-h-0 flex-1 flex-col gap-8 bg-[linear-gradient(170deg,#fffbf7_0%,#fff1e3_50%,#ffdfbf_100%)] px-6 pt-14 pb-8">
      <section className="wide:gap-12 flex flex-col gap-4">
        <div className="flex flex-col gap-4">
          <h1 className="text-[clamp(2rem,0.9rem+4.4vmin,5rem)] leading-[1.2] font-bold tracking-[-0.03em] whitespace-nowrap">
            택배 찾으러 <span className="text-brand-text">왔숑?</span>
          </h1>
          <p className="text-body-lg text-ink-secondary">
            앱의 수령 QR로 누구인지 확인하고,
            <br />
            꺼낸 택배의 바코드를 찍으면 끝나요.
          </p>
        </div>
        <StartButton className="wide:flex hidden" />
      </section>

      <div className="wide:h-full flex min-h-0 flex-1 items-center justify-center">
        <Mascot
          pose="box"
          priority
          className="wide:w-[min(90%,62dvh)] motion-safe:animate-float w-[min(80%,44dvh)]"
        />
      </div>

      <StartButton className="wide:hidden flex" />
      <HomeVoice />
    </main>
  );
}

function StartButton({ className }: { className: string }) {
  return (
    <Link
      href="/student/scan"
      className={`pressable shadow-brand h-24 items-center justify-center gap-4 rounded-xl bg-[linear-gradient(135deg,#ffa04a_0%,#f07a1a_100%)] px-8 text-white ${className}`}
    >
      <Icon name="scanBarcode" className="size-9" />
      <span className="text-title font-bold">택배 찾기</span>
    </Link>
  );
}
