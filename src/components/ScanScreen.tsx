'use client';

import { env } from '@/lib/env';

import { Button } from './Button';
import { Card } from './Card';
import { Mascot } from './Mascot';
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
    <main className="wide:grid wide:grid-cols-[1fr_1fr] wide:items-center wide:gap-14 wide:px-14 wide:py-8 flex flex-1 flex-col gap-6 px-5 pt-2 pb-8">
      <section className="flex flex-col gap-5">
        <div className="flex items-end gap-4">
          <Mascot pose="sit" className="wide:w-36 w-24 shrink-0" />
          <h2 className="text-display pb-2 font-bold">{title}</h2>
        </div>
        <Card className="flex flex-col gap-4">
          <ol className="flex flex-col gap-4">
            {steps.map((step, index) => (
              <li key={step} className="text-body-lg flex items-center gap-4">
                <span className="bg-brand-soft text-brand-text text-body flex size-10 shrink-0 items-center justify-center rounded-full font-bold">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </Card>

        {env.useMock && mockScans.length > 0 && (
          <div className="border-line-strong flex flex-col gap-3 rounded-xl border-2 border-dashed p-4">
            <p className="text-caption text-ink-tertiary font-semibold">
              목업 모드: 카메라 대신 아래 버튼으로 인식해요
            </p>
            <div className="flex flex-wrap gap-2">
              {mockScans.map(({ label, qrToken }) => (
                <Button
                  key={label}
                  variant="outline"
                  size="m"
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

      {/* 카메라 뷰파인더 자리 (앱 회수 화면의 바코드 카메라와 같은 모양) */}
      <section className="bg-scanner wide:max-w-none relative aspect-square w-full max-w-120 self-center overflow-hidden rounded-2xl">
        <div className="absolute inset-[16%]">
          {(
            [
              'top-0 left-0 border-t-4 border-l-4 rounded-tl-lg',
              'top-0 right-0 border-t-4 border-r-4 rounded-tr-lg',
              'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-lg',
              'bottom-0 right-0 border-r-4 border-b-4 rounded-br-lg',
            ] as const
          ).map((corner) => (
            <span key={corner} className={`absolute size-[22%] border-white ${corner}`} />
          ))}
          {!isPending && (
            <span className="bg-brand motion-safe:animate-scan-line absolute inset-x-[6%] top-1/2 h-1 rounded-full shadow-[0_0_18px_3px_rgb(251_187_124/0.6)]" />
          )}
        </div>
        {isPending ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-black/60">
            <Spinner className="size-14" />
            <p className="text-heading font-bold text-white">확인하고 있어요</p>
          </div>
        ) : (
          <p className="text-body text-line-strong absolute inset-x-0 bottom-[5%] text-center">
            QR 코드를 네모 안에 맞춰 주세요
          </p>
        )}
      </section>
    </main>
  );
}
