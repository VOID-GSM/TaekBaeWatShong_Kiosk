/**
 * Next.js 서버에서만 쓰는 ElevenLabs 음성 합성 클라이언트. (API 키가 브라우저 번들에 들어가지 않게 route handler 에서만 import 한다.)
 * 고정 안내 음성을 만드는 scripts/generate-voices.mjs 와 같은 목소리·모델을 쓴다.
 */

/** 모델을 정하지 않았을 때 쓰는 모델. 한국어를 지원하는 모델 중 품질이 안정적이다. */
export const DEFAULT_MODEL_ID = 'eleven_multilingual_v2';
const OUTPUT_FORMAT = 'mp3_44100_128';
/** 키오스크 앞 학생이 기다리는 시간이라, 이보다 오래 걸리면 포기하고 이름 없는 안내를 튼다. */
const TIMEOUT_MS = 8_000;

/** ELEVENLABS_API_KEY 나 ELEVENLABS_VOICE_ID 가 없으면 null. 이때는 이름을 넣은 안내를 만들지 않는다. */
function config() {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID;
  if (!apiKey || !voiceId) return null;
  return { apiKey, voiceId, modelId: process.env.ELEVENLABS_MODEL_ID || DEFAULT_MODEL_ID };
}

export const isSpeechConfigured = () => config() !== null;

/** 문장을 mp3 로 만든다. 설정이 없거나 실패하면 에러를 던진다. */
export async function synthesizeSpeech(text: string): Promise<ArrayBuffer> {
  const settings = config();
  if (!settings)
    throw new Error('ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID 환경 변수를 확인해 주세요.');

  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(settings.voiceId)}?output_format=${OUTPUT_FORMAT}`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': settings.apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({ text, model_id: settings.modelId }),
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  if (!response.ok) {
    // 응답 본문에 보낸 문장(학생 이름)이 들어 있을 수 있어 상태 코드만 남긴다.
    throw new Error(`ElevenLabs 음성 합성 실패 (${response.status})`);
  }
  return response.arrayBuffer();
}
