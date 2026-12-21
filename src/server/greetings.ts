import { isSpeechConfigured, synthesizeSpeech } from './elevenlabs';

/**
 * 수령 QR 을 확인한 사람의 이름을 넣은 인사 음성. "어서오세요, 000님. ..."
 *
 * 이름은 서버가 수령 QR 확인 응답으로 준 값만 쓴다. 브라우저가 보낸 문장을 그대로 읽어 주는 API 를 두면
 * 누구나 ElevenLabs 사용량을 쓸 수 있으므로, QR 확인 때 여기서 음성을 만들어 두고 브라우저에는 꺼내 갈 id 만 준다.
 */

export const greetingText = (name: string) =>
  `어서오세요, ${name}님. 택배의 바코드를 스캐너에 인식해주세요.`;

/** 만든 인사를 꺼내 갈 수 있는 시간. 자동 재생이 막혀 처음 입력 때 다시 받아 가는 경우까지 넉넉히 둔다. */
const GREETING_TTL_MS = 3 * 60_000;
/** 같은 사람이 또 오면 다시 만들지 않는다. mp3 하나가 수십 KB 라 이 정도는 메모리에 둔다. */
const MAX_CACHED_NAMES = 100;

type Store = {
  /** 인사 id → 음성 (만드는 중이면 아직 끝나지 않은 Promise) */
  pending: Map<string, { audio: Promise<ArrayBuffer>; expiresAt: number }>;
  /** 이름 → 음성. Map 의 순서를 오래된 순으로 써서 넘치면 앞에서부터 지운다. */
  byName: Map<string, Promise<ArrayBuffer>>;
};

// 개발 서버는 route 마다 모듈을 따로 불러올 수 있어, QR 확인 route 와 인사 route 가 같은 저장소를 보도록 globalThis 에 둔다.
const globalStore = globalThis as typeof globalThis & { __kioskGreetings?: Store };
const store: Store = (globalStore.__kioskGreetings ??= { pending: new Map(), byName: new Map() });

function audioFor(name: string): Promise<ArrayBuffer> {
  const cached = store.byName.get(name);
  if (cached) {
    store.byName.delete(name);
    store.byName.set(name, cached);
    return cached;
  }
  const audio = synthesizeSpeech(greetingText(name));
  store.byName.set(name, audio);
  // 실패한 음성은 기억하지 않아 다음에 다시 만든다.
  audio.catch(() => {
    if (store.byName.get(name) === audio) store.byName.delete(name);
  });
  while (store.byName.size > MAX_CACHED_NAMES) {
    const oldest = store.byName.keys().next().value;
    if (oldest === undefined) break;
    store.byName.delete(oldest);
  }
  return audio;
}

function removeExpired(now: number) {
  for (const [id, entry] of store.pending) {
    if (entry.expiresAt <= now) store.pending.delete(id);
  }
}

/**
 * 인사 음성을 만들기 시작하고, 꺼내 갈 id 를 돌려준다. QR 확인 응답을 늦추지 않도록 기다리지 않는다.
 * ElevenLabs 설정이 없거나 이름이 비었으면 null — 브라우저는 이름 없는 안내를 튼다.
 */
export function prepareGreeting(name: string | null | undefined): string | null {
  const trimmed = name?.trim();
  if (!trimmed || !isSpeechConfigured()) return null;

  const now = Date.now();
  removeExpired(now);
  const id = crypto.randomUUID();
  const audio = audioFor(trimmed);
  // 꺼내 가기 전에 실패해도 처리되지 않은 Promise 거부로 남지 않게 한다.
  audio.catch((error: unknown) => console.error('[greeting]', error));
  store.pending.set(id, { audio, expiresAt: now + GREETING_TTL_MS });
  return id;
}

/** id 의 인사 음성. 없거나 만료됐으면 null, 만들다 실패했으면 에러를 던진다. */
export async function getGreeting(id: string): Promise<ArrayBuffer | null> {
  removeExpired(Date.now());
  const entry = store.pending.get(id);
  return entry ? entry.audio : null;
}
