import type { FaceDetection, Results } from '@mediapipe/face_detection';

const BASE = '/face-detection/';
/** 모델이 작은 그림으로 줄여서 보므로 이보다 크게 넣어도 정확해지지 않는다. */
const INPUT_WIDTH = 320;
/** 얼굴 너비가 화면의 이 비율보다 작으면 멀리 지나가는 사람으로 본다. (파이 카메라 모듈 기준 약 2m) */
const MIN_FACE_WIDTH = 0.12;

let loading: Promise<(video: HTMLVideoElement) => Promise<boolean>> | null = null;

/**
 * 화면 앞에 사람이 있는지 보는 함수를 준비한다. 한 번 불러오면 계속 다시 쓴다.
 * 얼굴이 있는지만 볼 뿐 누구인지는 알아내지 않고, 영상을 저장하거나 밖으로 보내지 않는다.
 */
export function loadFaceFinder() {
  loading ??= createFaceFinder().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

async function createFaceFinder() {
  await loadScript(`${BASE}face_detection.js`);
  // 이 패키지는 import 로 쓸 수 없고 전역 변수로만 제공된다.
  const { FaceDetection: Detector } = window as unknown as {
    FaceDetection: new (config: { locateFile: (file: string) => string }) => FaceDetection;
  };
  const detector = new Detector({ locateFile: (file) => BASE + file });
  detector.setOptions({ model: 'short', minDetectionConfidence: 0.6 });
  let results: Results | null = null;
  detector.onResults((next) => {
    results = next;
  });
  await detector.initialize();

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  return async (video: HTMLVideoElement) => {
    if (!context || !video.videoWidth) return false;
    canvas.width = INPUT_WIDTH;
    canvas.height = Math.round((INPUT_WIDTH * video.videoHeight) / video.videoWidth);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    results = null;
    await detector.send({ image: canvas });
    const { detections = [] } = (results as Results | null) ?? {};
    return detections.some(({ boundingBox }) => boundingBox.width >= MIN_FACE_WIDTH);
  };
}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error(`${src} 를 불러오지 못했습니다`));
    };
    document.head.append(script);
  });
}
