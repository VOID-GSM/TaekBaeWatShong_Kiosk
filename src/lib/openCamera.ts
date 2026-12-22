/**
 * 키오스크용으로 지정한 카메라 이름. 라즈베리파이는 카메라 모듈을 이 이름의 가상 웹캠으로 내보낸다.
 * 같은 기기에 꽂힌 USB 웹캠은 택배함 감시가 쓰므로, 이 이름이 보이면 늘 이쪽을 먼저 연다.
 */
const KIOSK_CAMERA_LABEL = 'QR-Camera';

const VIDEO: MediaTrackConstraints = { width: { ideal: 1280 }, height: { ideal: 720 } };

const open = (video: MediaTrackConstraints) =>
  navigator.mediaDevices.getUserMedia({ audio: false, video: { ...VIDEO, ...video } });
const openById = (deviceId: string) => open({ deviceId: { exact: deviceId } });

/** 카메라 목록. 키오스크용 카메라를 맨 앞에 둔다. (권한을 받기 전에는 이름이 비어 있다.) */
async function listCameras() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const cameras = devices.filter(({ kind, deviceId }) => kind === 'videoinput' && deviceId);
  const isKiosk = ({ label }: MediaDeviceInfo) => label.includes(KIOSK_CAMERA_LABEL);
  return {
    kiosk: cameras.find(isKiosk),
    others: cameras.filter((camera) => !isKiosk(camera)),
  };
}

const isBusy = (error: unknown) =>
  error instanceof DOMException && error.name === 'NotReadableError';

/**
 * 카메라를 연다. 키오스크용 카메라 → 브라우저 기본 카메라 순서이고,
 * 기본 카메라를 다른 프로그램이 쓰고 있으면 남은 카메라를 차례로 시도한다.
 */
export async function openCamera(): Promise<MediaStream> {
  const { kiosk } = await listCameras();
  if (kiosk) return openById(kiosk.deviceId);

  let stream: MediaStream | null = null;
  let failure: unknown = null;
  try {
    stream = await open({ facingMode: 'environment' });
  } catch (error) {
    if (!isBusy(error)) throw error;
    failure = error;
  }

  // 권한을 막 받은 참이면 이제 이름이 보인다.
  const cameras = await listCameras();
  if (cameras.kiosk) {
    stream?.getTracks().forEach((track) => track.stop());
    return openById(cameras.kiosk.deviceId);
  }
  if (stream) return stream;

  for (const { deviceId } of cameras.others) {
    try {
      return await openById(deviceId);
    } catch (error) {
      if (!isBusy(error)) throw error;
    }
  }
  throw failure;
}
