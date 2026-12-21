'use client';

import { useEffect } from 'react';

import { playVoice, type VoiceLine } from '@/lib/voice';

/** 화면에 들어오면 음성 안내를 한 번 튼다. skip 이 true 를 돌려주면 건너뛴다. */
export function useVoiceOnMount(line: VoiceLine, skip?: () => boolean) {
  useEffect(() => {
    if (skip?.()) return;
    playVoice(line);
    // 화면에 처음 들어왔을 때만 튼다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line]);
}
