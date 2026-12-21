import { env } from './env';

/**
 * 키오스크 음성 안내 대본. 화면의 "왔숑" 말투에 맞춰 짧게 끊었다.
 * public/sounds/kiosk_<이름>.mp3 가 있으면 그 파일을 틀고, 없으면 브라우저 음성 합성으로 이 문장을 읽는다.
 */
export const VOICE_LINES = {
  welcome: '택배 찾으러 왔숑? 화면의 택배 찾기 버튼을 눌러 주세요.',
  qr_guide: '앱에서 수령 QR을 띄워서 카메라에 보여 주세요.',
  qr_ok: '확인됐어요. 꺼낸 택배의 바코드를 스캐너에 대 주세요.',
  qr_fail: 'QR을 확인하지 못했어요. 앱에서 QR을 새로 띄워 주세요.',
  claim_done: '수령이 완료됐어요. 안녕히 가세요.',
  not_owner: '본인이나 대리 수령인으로 지정된 택배만 찾을 수 있어요.',
  not_found: '등록되지 않은 택배예요. 학생생활안전부에 문의해 주세요.',
  already: '이미 수령된 택배예요.',
  timeout: '시간이 지나서 처음 화면으로 돌아갈게요.',
} as const;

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
    if (played === 'notAllowed') playOnFirstInput(line, id);
  })();
}

/**
 * 브라우저는 화면을 한 번도 누르지 않은 페이지의 소리를 막는다 (자동 재생 정책).
 * 막혔으면 처음 화면을 누르거나 스캐너 입력이 들어올 때 다시 튼다. 그 사이 다른 안내를 틀었으면 건너뛴다.
 * 키오스크 Chrome 을 --autoplay-policy=no-user-gesture-required 로 띄우면 막히지 않는다.
 */
function playOnFirstInput(line: VoiceLine, id: number) {
  // 터치는 손을 뗄 때(pointerup) 소리를 틀 수 있게 된다.
  const events = ['pointerup', 'keydown'] as const;
  const retry = () => {
    events.forEach((event) => window.removeEventListener(event, retry, true));
    if (id === playId) playVoice(line);
  };
  events.forEach((event) => window.addEventListener(event, retry, { capture: true }));
}

type PlayResult = 'ended' | 'missing' | 'stopped' | 'notAllowed';

/** mp3 를 끝까지 튼다. 파일이 없으면 'missing', 자동 재생이 막히면 'notAllowed', 중간에 멈추면 'stopped'. */
function playFile(src: string): Promise<PlayResult> {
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
      missingFiles.add(src);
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
