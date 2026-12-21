import { env } from './env';
import voiceLines from './voice-lines.json';

/**
 * 키오스크 음성 안내 대본 (voice-lines.json). 화면의 "왔숑" 말투에 맞춰 짧게 끊었다.
 * public/sounds/kiosk_<이름>.mp3 가 있으면 그 파일을 틀고, 없으면 브라우저 음성 합성으로 이 문장을 읽는다.
 * mp3 는 scripts/generate-voices.mjs 가 이 대본으로 ElevenLabs 에서 만든다.
 *
 * QR 확인 뒤에는 이름을 넣은 인사("어서오세요, 000님. ...")를 키오스크 서버가 그때그때 만들어 틀고({@link playGreeting}),
 * 만들지 못했을 때만 이름 없는 qr_ok 를 튼다.
 */
export const VOICE_LINES = voiceLines;

export type VoiceLine = keyof typeof VOICE_LINES;

const lineSrc = (line: VoiceLine) => `/sounds/kiosk_${line}.mp3`;

/** 지금 재생 중인 안내. 새 안내를 틀면 이전 안내는 멈춘다. */
let playId = 0;
let stopCurrent: (() => void) | null = null;
let lastPlayedAt = 0;
/** 서버에 없는 mp3. 매번 다시 요청하지 않고 바로 음성 합성으로 넘어간다. */
const missingFiles = new Set<string>();

/** 방금 전에 안내한 적이 있는지 (첫 화면 인사를 건너뛸 때 쓴다) */
export const playedVoiceWithin = (ms: number) => Date.now() - lastPlayedAt < ms;

/** 재생 중인 안내를 멈춘다. */
export function stopVoice() {
  playId += 1;
  stopCurrent?.();
  stopCurrent = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

/**
 * 음성 안내를 튼다. 이전 안내는 끊고 새 안내를 튼다.
 * mp3 가 없으면 브라우저 음성 합성으로 읽고, 한국어 음성이 없으면 조용히 넘어간다.
 */
export function playVoice(line: VoiceLine) {
  if (!env.voiceEnabled || typeof window === 'undefined') return;
  stopVoice();
  const id = playId;
  lastPlayedAt = Date.now();

  void (async () => {
    const played = await playFile(lineSrc(line));
    if (id !== playId) return;
    if (played === 'missing') speak(VOICE_LINES[line]);
    if (played === 'notAllowed') playOnFirstInput(() => playVoice(line), id);
  })();
}

/**
 * 수령 QR 을 확인한 사람의 이름을 넣은 인사를 튼다. 키오스크 서버가 QR 확인 때 만들기 시작한 음성을 받아 온다.
 * id 가 없거나(ElevenLabs 설정 없음) 받아 오지 못하면 이름 없는 qr_ok 안내를 튼다.
 */
export function playGreeting(greetingId: string | null) {
  if (!env.voiceEnabled || typeof window === 'undefined') return;
  if (!greetingId) return playVoice('qr_ok');
  stopVoice();
  const id = playId;
  lastPlayedAt = Date.now();

  void (async () => {
    const src = await fetchGreeting(greetingId, id);
    if (id !== playId) {
      if (src) URL.revokeObjectURL(src);
      return;
    }
    if (!src) return playVoice('qr_ok');
    const played = await playFile(src, { rememberMissing: false });
    URL.revokeObjectURL(src);
    if (id !== playId) return;
    if (played === 'missing') playVoice('qr_ok');
    if (played === 'notAllowed') playOnFirstInput(() => playGreeting(greetingId), id);
  })();
}

/** 인사 음성을 받아 재생할 주소(blob URL)로 만든다. 받는 중에 다른 안내를 틀면 받기를 멈춘다. */
async function fetchGreeting(greetingId: string, id: number): Promise<string | null> {
  const controller = new AbortController();
  stopCurrent = () => controller.abort();
  try {
    const response = await fetch('/api/kiosk/voice/greeting', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ greetingId }),
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return URL.createObjectURL(await response.blob());
  } catch {
    return null;
  } finally {
    if (id === playId) stopCurrent = null;
  }
}

/**
 * 브라우저는 화면을 한 번도 누르지 않은 페이지의 소리를 막는다 (자동 재생 정책).
 * 막혔으면 처음 화면을 누르거나 스캐너 입력이 들어올 때 다시 튼다. 그 사이 다른 안내를 틀었으면 건너뛴다.
 * 키오스크 Chrome 을 --autoplay-policy=no-user-gesture-required 로 띄우면 막히지 않는다.
 */
function playOnFirstInput(replay: () => void, id: number) {
  // 터치는 손을 뗄 때(pointerup) 소리를 틀 수 있게 된다.
  const events = ['pointerup', 'keydown'] as const;
  const retry = () => {
    events.forEach((event) => window.removeEventListener(event, retry, true));
    if (id === playId) replay();
  };
  events.forEach((event) => window.addEventListener(event, retry, { capture: true }));
}

type PlayResult = 'ended' | 'missing' | 'stopped' | 'notAllowed';

/**
 * mp3 를 끝까지 튼다. 파일이 없으면 'missing', 자동 재생이 막히면 'notAllowed', 중간에 멈추면 'stopped'.
 * rememberMissing 이 true 면 없는 파일을 기억해 다음부터 요청하지 않는다 (한 번 쓰고 버리는 blob URL 은 false).
 */
function playFile(src: string, { rememberMissing = true } = {}): Promise<PlayResult> {
  if (missingFiles.has(src)) return Promise.resolve('missing');

  return new Promise((resolve) => {
    const audio = new Audio(src);
    const finish = (result: PlayResult) => {
      audio.onended = null;
      audio.onerror = null;
      resolve(result);
    };
    audio.onended = () => finish('ended');
    audio.onerror = () => {
      if (rememberMissing) missingFiles.add(src);
      finish('missing');
    };
    stopCurrent = () => {
      audio.pause();
      finish('stopped');
    };
    audio.play().catch((error: unknown) => {
      // 파일이 없으면 onerror 가 따로 처리한다. 여기서는 자동 재생이 막힌 경우만 본다.
      if (error instanceof DOMException && error.name === 'NotAllowedError') finish('notAllowed');
    });
  });
}

function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.toLowerCase().startsWith('ko'));
  // 한국어 음성이 없으면 영어 음성이 한국어를 이상하게 읽으므로 읽지 않는다.
  if (!voice) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  window.speechSynthesis.speak(utterance);
}

// 음성 목록은 처음에 비어 있다가 나중에 채워지므로, 미리 한 번 불러 둔다.
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener('voiceschanged', () =>
    window.speechSynthesis.getVoices(),
  );
}
