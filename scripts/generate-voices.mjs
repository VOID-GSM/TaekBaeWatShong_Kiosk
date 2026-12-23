/**
 * 키오스크 안내 음성(public/sounds/kiosk_<이름>.mp3)을 ElevenLabs API 로 만든다. 대본은 src/lib/voice-lines.json 에 있다.
 *
 *   pnpm voices                 # 전부 다시 만들기
 *   pnpm voices qr_ok already   # 고친 대본만 다시 만들기
 *
 * .env.local 의 ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, ELEVENLABS_MODEL_ID(선택)를 쓴다.
 * 무료 요금제에서는 Voice Library 목소리를 API 로 쓸 수 없다 (402). 그때는 웹에서 만들어 내려받는다.
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = join(root, '.env.local');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const apiKey = process.env.ELEVENLABS_API_KEY;
const voiceId = process.env.ELEVENLABS_VOICE_ID;
const modelId = process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';
if (!apiKey || !voiceId) {
  console.error('.env.local 에 ELEVENLABS_API_KEY 와 ELEVENLABS_VOICE_ID 를 넣어 주세요.');
  process.exit(1);
}

const lines = JSON.parse(await readFile(join(root, 'src/lib/voice-lines.json'), 'utf8'));
const requested = process.argv.slice(2);
const unknown = requested.filter((name) => !(name in lines));
if (unknown.length > 0) {
  console.error(
    `없는 대본 이름: ${unknown.join(', ')}\n있는 이름: ${Object.keys(lines).join(', ')}`,
  );
  process.exit(1);
}
const targets = requested.length > 0 ? requested : Object.keys(lines);

const outDir = join(root, 'public/sounds');
await mkdir(outDir, { recursive: true });

for (const name of targets) {
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text: lines[name], model_id: modelId }),
    },
  );
  if (!response.ok) {
    console.error(`${name}: 실패 (${response.status}) ${await response.text()}`);
    // process.exit 를 바로 부르면 Windows 에서 열린 연결을 닫다가 Node 가 비정상 종료한다.
    process.exitCode = 1;
    break;
  }
  const file = join(outDir, `kiosk_${name}.mp3`);
  await writeFile(file, Buffer.from(await response.arrayBuffer()));
  process.stdout.write(`${name}: ${lines[name]} → public/sounds/kiosk_${name}.mp3\n`);
}
