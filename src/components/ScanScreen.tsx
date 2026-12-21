'use client';

import { env } from '@/lib/env';

import { Button } from './Button';
import { Spinner } from './Spinner';

type ScanScreenProps = {
  /** 큰 안내 문구 */
  title: string;
  /** 사용자가 차례로 할 일 */
  steps: string[];
  isPending: boolean;
  onScan: (qrToken: string) => void;
  /** 목업 모드에서만 보이는 테스트 버튼. qrToken 이 함수면 누를 때마다 새 값을 만든다. */
  mockScans?: { label: string; qrToken: string | (() => string) }[];
};

/**
 * 기사님·학생 QR 인식 화면의 공통 틀.
 * 지금은 카메라 자리만 그려 두고, 실제 인식은 4단계에서 붙인다.
 */
export function ScanScreen({ title, steps, isPending, onScan, mockScans = [] }: ScanScreenProps) {
  return (
    <main className="grid flex-1 grid-cols-[1fr_1.1fr] items-center gap-16 px-16 py-12 portrait:grid-cols-1 portrait:grid-rows-[auto_1fr] portrait:gap-12">
      <section className="flex flex-col gap-10">
        <h2 className="font-display text-7xl leading-tight break-keep">{title}</h2>
        <ol className="flex flex-col gap-6">
          {steps.map((step, index) => (
            <li key={step} className="flex items-center gap-5 text-3xl font-medium">
              <span className="bg-brand-soft text-brand-text font-display flex size-14 shrink-0 items-center justify-center rounded-full text-3xl">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>

        {env.useMock && mockScans.length > 0 && (
          <div className="border-line-strong flex flex-col gap-4 rounded-3xl border-2 border-dashed p-6">
            <p className="text-ink-tertiary text-xl font-bold">
              목업 모드: 카메라 대신 아래 버튼으로 인식해요
            </p>
            <div className="flex flex-wrap gap-3">
              {mockScans.map(({ label, qrToken }) => (
                <Button
                  key={label}
                  variant="neutral"
                  size="md"
                  disabled={isPending}
                  onClick={() => onScan(typeof qrToken === 'function' ? qrToken() : qrToken)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 카메라 뷰파인더 자리 */}
      <section className="bg-ink relative aspect-square w-full max-w-[42rem] justify-self-center overflow-hidden rounded-[2.5rem]">
        <div className="absolute inset-[14%]">
          {(
            [
              'top-0 left-0 border-t-8 border-l-8',
              'top-0 right-0 border-t-8 border-r-8',
              'bottom-0 left-0 border-b-8 border-l-8',
              'bottom-0 right-0 border-r-8 border-b-8',
            ] as const
          ).map((corner) => (
            <span key={corner} className={`absolute size-20 rounded-md border-white ${corner}`} />
          ))}
        </div>
        {isPending ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-black/60">
            <Spinner className="size-20" />
            <p className="text-3xl font-bold text-white">확인하고 있어요</p>
          </div>
        ) : (
          <>
            <span className="bg-brand motion-safe:animate-scan-line absolute inset-x-[16%] h-1.5 rounded-full shadow-[0_0_24px_4px_rgb(251_187_124/0.6)] motion-reduce:top-1/2" />
            <p className="text-line-strong absolute inset-x-0 bottom-[5%] text-center text-2xl">
              QR 코드를 네모 안에 맞춰 주세요
            </p>
          </>
        )}
      </section>
    </main>
  );
}
