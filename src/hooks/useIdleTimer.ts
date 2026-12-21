'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

type UseIdleTimerOptions = {
  /** 입력이 없을 때 onIdle 까지 걸리는 시간 (초) */
  timeoutSeconds: number;
  onIdle: () => void;
  /** false 면 타이머를 멈춘다. */
  enabled?: boolean;
};

/**
 * 화면 입력(터치·키보드)이 없으면 onIdle 을 부른다. 남은 시간(초)과 타이머를 다시 시작하는 reset 을 돌려준다.
 * USB 바코드 스캐너는 키보드 입력으로 들어오므로 스캔도 입력으로 친다.
 */
export function useIdleTimer({ timeoutSeconds, onIdle, enabled = true }: UseIdleTimerOptions) {
  const [remaining, setRemaining] = useState(timeoutSeconds);
  const [prevEnabled, setPrevEnabled] = useState(enabled);
  const deadlineRef = useRef(0);

  // 타이머가 다시 켜지면 남은 시간을 처음 값으로 되돌린다 (이전 화면의 값이 잠깐 보이지 않게).
  if (enabled !== prevEnabled) {
    setPrevEnabled(enabled);
    if (enabled) setRemaining(timeoutSeconds);
  }
  const onIdleRef = useRef(onIdle);

  useEffect(() => {
    onIdleRef.current = onIdle;
  }, [onIdle]);

  const reset = useCallback(() => {
    deadlineRef.current = Date.now() + timeoutSeconds * 1000;
    setRemaining(timeoutSeconds);
  }, [timeoutSeconds]);

  useEffect(() => {
    if (!enabled) return;
    deadlineRef.current = Date.now() + timeoutSeconds * 1000;

    let fired = false;
    const tick = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0 && !fired) {
        fired = true;
        onIdleRef.current();
      }
    }, 250);

    const onActivity = () => {
      fired = false;
      reset();
    };
    ACTIVITY_EVENTS.forEach((event) =>
      window.addEventListener(event, onActivity, { passive: true }),
    );

    return () => {
      window.clearInterval(tick);
      ACTIVITY_EVENTS.forEach((event) => window.removeEventListener(event, onActivity));
    };
  }, [enabled, reset, timeoutSeconds]);

  return { remaining, reset };
}
