'use client';

import { useEffect } from 'react';

import { reserveCamera } from '@/lib/cameraLock';
import { loadFaceFinder } from '@/lib/faceFinder';
import { openCamera } from '@/lib/openCamera';
import { playedVoiceWithin, playVoice } from '@/lib/voice';

/** 방금 수령을 마쳤거나 시간이 다 돼서 돌아왔으면, 떠나는 사람에게 인사하지 않도록 이 시간(ms) 동안은 건너뛴다. */
const SKIP_AFTER_RECENT_VOICE_MS = 60_000;
/** 사람이 있는지 확인하는 간격. 택배함 감시 AI 와 같은 기기에서 도므로 자주 보지 않는다. */
const CHECK_INTERVAL_MS = 500;
/** 이 시간 동안 앞에 머물러야 인사한다. (스쳐 지나가는 사람 거르기) */
const STAY_MS = 2000;
/** 고개를 잠깐 돌리는 등 이보다 짧게 안 보인 것은 계속 머문 것으로 친다. */
const BLINK_MS = 1200;
/** 이 시간 동안 안 보이면 떠난 것으로 보고, 다음에 오는 사람에게 다시 인사한다. */
const AWAY_MS = 8000;

/**
 * 첫 화면 인사. 카메라 앞에 사람이 잠시 머물면 한 번 인사하고, 그 사람이 떠난 뒤 다른 사람이 오면 다시 인사한다.
 * 카메라나 인식 모델을 쓸 수 없으면 예전처럼 화면이 열릴 때 한 번 인사한다.
 */
export function HomeVoice() {
  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let stream: MediaStream | null = null;
    // 방금 안내를 들은 사람이 아직 앞에 있을 수 있으니 이미 인사한 것으로 친다. 떠나면 풀린다.
    let greeted = playedVoiceWithin(SKIP_AFTER_RECENT_VOICE_MS);
    const skipFallback = greeted;
    let arrivedAt: number | null = null;
    let lastSeenAt = performance.now();

    const { previous, release } = reserveCamera();
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;

    const watch = async (hasPerson: (video: HTMLVideoElement) => Promise<boolean>) => {
      while (!cancelled) {
        const seen = await hasPerson(video);
        if (cancelled) return;
        const now = performance.now();
        if (seen) {
          arrivedAt ??= now;
          lastSeenAt = now;
        } else {
          if (now - lastSeenAt >= BLINK_MS) arrivedAt = null;
          if (now - lastSeenAt >= AWAY_MS) greeted = false;
        }
        if (seen && arrivedAt !== null && now - arrivedAt >= STAY_MS && !greeted) {
          greeted = true;
          playVoice('welcome');
        }
        await new Promise((resolve) => (timer = window.setTimeout(resolve, CHECK_INTERVAL_MS)));
      }
    };

    const run = async () => {
      await previous;
      if (cancelled) return;
      try {
        stream = await openCamera();
        if (cancelled) return;
        video.srcObject = stream;
        const [hasPerson] = await Promise.all([loadFaceFinder(), video.play()]);
        await watch(hasPerson);
      } catch (error) {
        if (cancelled) return;
        console.error('[greet]', error);
        if (!skipFallback) playVoice('welcome');
      }
    };

    const close = () => {
      stream?.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
      release();
    };

    let opened = false;
    const opening = run().finally(() => {
      opened = true;
      close();
    });
    void opening;

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      // 카메라를 이미 열었으면 바로 닫아 다음 화면이 기다리지 않게 한다. 여는 중이면 위의 finally 가 닫는다.
      if (!opened && stream) close();
    };
  }, []);

  return null;
}
