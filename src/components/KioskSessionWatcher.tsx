'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect } from 'react';

import { useIdleTimer } from '@/hooks/useIdleTimer';
import { env } from '@/lib/env';
import { endKioskSession } from '@/lib/session';
import { playVoice, stopVoice } from '@/lib/voice';

import { Button } from './Button';
import { Mascot } from './Mascot';
import { Modal } from './Modal';

/** 남은 시간이 이 값(초) 이하가 되면 경고를 띄운다. */
const WARNING_SECONDS = 10;

/**
 * 키오스크 전체에서 세션 수명을 관리한다. 루트 레이아웃에 한 번만 둔다.
 * - 메인(/)으로 돌아오면 세션을 끝낸다. ("처음으로" 버튼, 완료 후 이동 모두 포함)
 * - 메인이 아닌 화면에서 입력이 없으면 경고를 띄우며 음성으로 알리고, 시간이 다 되면 메인으로 보낸다.
 */
export function KioskSessionWatcher() {
  const pathname = usePathname();
  const router = useRouter();
  const isHome = pathname === '/';

  useEffect(() => {
    if (isHome) endKioskSession();
  }, [isHome]);

  // 세션은 메인에 도착했을 때 위 effect 가 지운다. 여기서 먼저 지우면
  // RequireSession 이 세션이 없다고 보고 QR 화면으로 보내 버린다.
  const goHome = useCallback(() => router.replace('/'), [router]);

  const { remaining, reset } = useIdleTimer({
    timeoutSeconds: env.idleTimeoutSeconds,
    onIdle: goHome,
    enabled: !isHome,
  });

  const showWarning = !isHome && remaining > 0 && remaining <= WARNING_SECONDS;

  // 경고 창이 뜰 때 "처음 화면으로 돌아갈게요" 안내를 튼다. 계속 쓰려고 화면을 만져 창이 닫히면 안내를 끊는다.
  useEffect(() => {
    if (!showWarning) return;
    playVoice('timeout');
    return () => stopVoice();
  }, [showWarning]);

  if (!showWarning) return null;

  return (
    <Modal labelledBy="idle-warning-title">
      <Mascot pose="sleep" className="w-36" />
      <div className="flex flex-col gap-2">
        <h2 id="idle-warning-title" className="text-title font-bold">
          아직 사용 중이신가요?
        </h2>
        <p className="text-body-lg text-ink-secondary">
          <b className="text-brand-text tabular-nums">{remaining}초</b> 뒤에 처음 화면으로 돌아가요
        </p>
      </div>
      <div className="grid w-full grid-cols-2 gap-3 pt-2">
        <Button variant="neutral" onClick={goHome}>
          처음으로
        </Button>
        <Button onClick={reset}>계속하기</Button>
      </div>
    </Modal>
  );
}
