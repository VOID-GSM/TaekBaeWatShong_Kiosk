'use client';

import { useVoiceOnMount } from '@/hooks/useVoiceOnMount';
import { playedVoiceWithin } from '@/lib/voice';

/** 방금 수령을 마쳤거나 시간이 다 돼서 돌아왔으면, 떠나는 사람에게 인사하지 않도록 이 시간(ms) 동안은 건너뛴다. */
const SKIP_AFTER_RECENT_VOICE_MS = 60_000;

/** 첫 화면 인사 */
export function HomeVoice() {
  useVoiceOnMount('welcome', () => playedVoiceWithin(SKIP_AFTER_RECENT_VOICE_MS));
  return null;
}
