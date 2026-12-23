/**
 * 첫 화면에서 사람이 왔는지 볼 때 쓰는 MediaPipe 파일을 public 으로 복사한다.
 * 외부 CDN 이 막힌 학교망에서도 되도록 이 사이트에서 직접 내려받게 한다. dev·build 때 자동으로 실행된다.
 */
import { cp, mkdir, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const from = dirname(fileURLToPath(import.meta.resolve('@mediapipe/face_detection/package.json')));
const to = fileURLToPath(new URL('../public/face-detection/', import.meta.url));

await mkdir(to, { recursive: true });
for (const file of await readdir(from)) {
  // 가까운 거리용 모델만 쓴다.
  const isNeeded = /^face_detection(\.js|_short.*|_solution.*)$/.test(file);
  if (isNeeded) await cp(join(from, file), join(to, file));
}
