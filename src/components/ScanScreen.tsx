'use client';

import { useId, useState } from 'react';

import { useKeyboardScanner } from '@/hooks/useKeyboardScanner';

import { Button } from './Button';
import { CameraScanner } from './CameraScanner';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { Spinner } from './Spinner';

export type ScanStep = {
  /** 할 일 (굵게) */
  title: string;
  /** 자세한 설명 (예: 앱의 어느 메뉴를 누르는지) */
  detail?: string;
};

type ScanScreenProps = {
  /** 큰 안내 문구 */
  title: string;
  /** 사용자가 차례로 할 일. 처음 들어오면 안내 창으로 보여 준다. */
  steps: ScanStep[];
  /** 안내 창 아래 작은 도움말 */
  tip?: string;
  isPending: boolean;
  /** true 면 인식을 잠시 멈춘다 (결과 안내 창이 떠 있을 때). */
  paused?: boolean;
  onScan: (qrToken: string) => void;
};

/**
 * 수령 QR 인식 화면의 틀. 카메라를 화면 가운데에 크게 두고, 사용 방법은 들어올 때 안내 창으로 먼저 보여 준다.
 * 안내 창을 닫으면 인식을 시작하고, "사용 방법" 버튼으로 다시 열 수 있다. 웹캠과 USB 스캐너 둘 다로 QR 을 받는다.
 */
export function ScanScreen({
  title,
  steps,
  tip,
  isPending,
  paused = false,
  onScan,
}: ScanScreenProps) {
  const [guideOpen, setGuideOpen] = useState(true);
  const enabled = !isPending && !paused && !guideOpen;
  useKeyboardScanner({ enabled, onScan });

  return (
    <main className="wide:px-14 wide:pb-8 flex min-h-0 flex-1 flex-col items-center gap-5 px-5 pt-2 pb-6">
      <h2 className="text-display text-center font-bold">{title}</h2>

      <div className="flex min-h-0 w-full flex-1 items-center justify-center">
        <CameraScanner
          kind="qr"
          enabled={enabled}
          onDetect={onScan}
          hint="QR 코드를 네모 안에 맞춰 주세요"
          className="aspect-square w-full max-w-[min(100%,58dvh)]"
          overlay={
            isPending && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-black/60">
                <Spinner className="size-14" />
                <p className="text-heading font-bold text-white">확인하고 있어요</p>
              </div>
            )
          }
        />
      </div>

      <Button variant="neutral" size="l" className="px-8" onClick={() => setGuideOpen(true)}>
        <Icon name="info" className="size-6" />
        사용 방법
      </Button>

      {guideOpen && (
        <ScanGuide title={title} steps={steps} tip={tip} onClose={() => setGuideOpen(false)} />
      )}
    </main>
  );
}

type ScanGuideProps = {
  title: string;
  steps: ScanStep[];
  tip?: string;
  onClose: () => void;
};

function ScanGuide({ title, steps, tip, onClose }: ScanGuideProps) {
  const titleId = useId();
  return (
    // 가로 화면은 세로가 낮아서 단계를 2칸으로 놓고, 세로가 더 낮으면 자세한 설명·도움말을 숨겨 한 화면에 들어가게 한다.
    <Modal
      labelledBy={titleId}
      className="across:max-w-240 short:gap-4 short:sm:p-8 low:gap-3 low:pt-5 low:pb-4 low:sm:p-6"
    >
      <h2 id={titleId} className="text-title font-bold">
        {title}
      </h2>
      <ol className="across:grid across:grid-cols-2 across:gap-x-8 across:gap-y-6 short:gap-y-4 low:gap-y-3 low:gap-x-5 flex w-full flex-col gap-5 text-left">
        {steps.map((step, index) => (
          <li key={step.title} className="flex items-start gap-4">
            <span className="bg-brand-soft text-brand-text text-body low:size-8 flex size-10 shrink-0 items-center justify-center rounded-full font-bold">
              {index + 1}
            </span>
            <span className="low:pt-0.5 flex min-w-0 flex-col gap-0.5 pt-1">
              <span className="text-body-lg font-semibold">{step.title}</span>
              {step.detail && (
                <span className="text-body text-ink-secondary low:hidden">{step.detail}</span>
              )}
            </span>
          </li>
        ))}
      </ol>
      {tip && (
        <p className="bg-brand-soft text-brand-text-strong text-body low:hidden flex w-full items-start gap-2 rounded-lg px-4 py-3 text-left">
          <Icon name="info" className="mt-0.5 size-5 shrink-0" />
          {tip}
        </p>
      )}
      <Button variant="brand" size="xl" fullWidth className="low:h-14" onClick={onClose}>
        닫고 QR 찍기
      </Button>
    </Modal>
  );
}
