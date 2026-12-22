'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

import { notifyScanActivity } from '@/hooks/useIdleTimer';
import { prepareCodeReader, readCode, type ScanKind } from '@/lib/codeReader';

import { Button } from './Button';
import { Spinner } from './Spinner';

/** 한 장을 읽고 나서 다음 장을 읽기까지 쉬는 시간. 느린 기기에서도 화면과 스캐너 입력이 밀리지 않게 한다. */
const READ_INTERVAL_MS = 80;
/** 같은 코드가 이 시간 동안 안 보였다가 다시 보여야 새로 인식한 것으로 친다. */
const SAME_CODE_GAP_MS = 2000;

type CameraState =
  { status: 'starting' } | { status: 'ready' } | { status: 'error'; message: string };

type CameraScannerProps = {
  kind: ScanKind;
  /** false 면 읽은 값을 버린다 (처리 중이거나 안내 창이 떠 있을 때). 카메라는 계속 켜 둔다. */
  enabled: boolean;
  onDetect: (text: string) => void;
  /** 화면 아래 안내 문구 */
  hint: string;
  className?: string;
  /** 카메라 위에 덮어 그릴 내용 (예: 확인 중 표시) */
  overlay?: ReactNode;
};

/**
 * 웹캠으로 QR·바코드를 읽는다. 카메라 화면 위에 앱 회수 화면과 같은 네모 틀을 그린다.
 * 코드가 카메라 앞에 계속 있으면 계속 읽히므로, 한 번 넘긴 코드는 잠깐 사라졌다 다시 보일 때만 다시 넘긴다.
 */
export function CameraScanner({
  kind,
  enabled,
  onDetect,
  hint,
  className = '',
  overlay,
}: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState<CameraState>({ status: 'starting' });
  const [attempt, setAttempt] = useState(0);

  const enabledRef = useRef(enabled);
  const onDetectRef = useRef(onDetect);
  const lastSeenRef = useRef({ text: '', at: 0 });

  useEffect(() => {
    enabledRef.current = enabled;
    onDetectRef.current = onDetect;
  }, [enabled, onDetect]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    let timer: number | undefined;

    const handleText = (text: string) => {
      const now = Date.now();
      const last = lastSeenRef.current;
      const isSameCode = text === last.text && now - last.at < SAME_CODE_GAP_MS;
      lastSeenRef.current = { text, at: now };
      if (isSameCode || !enabledRef.current) return;
      notifyScanActivity();
      onDetectRef.current(text);
    };

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });

    const readLoop = async () => {
      if (cancelled) return;
      try {
        if (context && video.videoWidth > 0) {
          if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth;
          if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight;
          context.drawImage(video, 0, 0);
          const image = context.getImageData(0, 0, canvas.width, canvas.height);
          const text = await readCode(image, kind);
          if (text && !cancelled) handleText(text);
        }
      } catch (error) {
        // 한 장을 못 읽어도 다음 장을 계속 읽는다.
        console.error('[scan]', error);
      }
      if (!cancelled) timer = window.setTimeout(readLoop, READ_INTERVAL_MS);
    };

    /*
     * 카메라를 한 번에 하나만 연다. 개발 모드(StrictMode)에서는 effect 가 곧바로 두 번 돌아서,
     * 앞에서 연 카메라가 닫히기 전에 다시 열면 Windows 에서 열기에 실패하거나(NotReadableError),
     * 늦게 끝난 앞의 실행이 같은 <video> 를 비워(srcObject = null) 화면이 검게 남는다.
     * 그래서 앞의 카메라가 완전히 닫힌 뒤에 열고, 취소된 실행은 <video> 를 건드리지 않는다.
     */
    const previous = cameraReleased;
    let release!: () => void;
    cameraReleased = new Promise((resolve) => (release = resolve));

    let stream: MediaStream | null = null;
    let settled = false;

    (async () => {
      await previous;
      if (cancelled) return;
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotSupportedError');
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (cancelled) return;
      video.srcObject = stream;
      await Promise.all([video.play(), prepareCodeReader()]);
      if (cancelled) return;
      readLoop();
      setCamera({ status: 'ready' });
    })()
      .catch((error: unknown) => {
        stopStream(stream, video);
        if (cancelled) return;
        console.error('[camera]', error);
        setCamera({ status: 'error', message: cameraErrorMessage(error) });
      })
      .finally(() => {
        settled = true;
        if (cancelled) {
          stopStream(stream, video);
          release();
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      // 아직 여는 중이면 위의 finally 가 닫고 풀어 준다.
      if (!settled) return;
      stopStream(stream, video);
      release();
    };
  }, [kind, attempt]);

  const retry = () => {
    setCamera({ status: 'starting' });
    setAttempt((count) => count + 1);
  };

  return (
    <section className={`bg-scanner relative overflow-hidden rounded-2xl ${className}`}>
      {/* 앞을 보는 웹캠이라 거울처럼 좌우를 뒤집어 보여 준다 (인식은 원본 영상으로 한다). */}
      <video
        ref={videoRef}
        muted
        playsInline
        className={`absolute inset-0 size-full -scale-x-100 object-cover transition-opacity ${
          camera.status === 'ready' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div className={`absolute ${kind === 'qr' ? 'inset-[16%]' : 'inset-x-[8%] inset-y-[24%]'}`}>
        {(
          [
            'top-0 left-0 border-t-4 border-l-4 rounded-tl-lg',
            'top-0 right-0 border-t-4 border-r-4 rounded-tr-lg',
            'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-lg',
            'bottom-0 right-0 border-r-4 border-b-4 rounded-br-lg',
          ] as const
        ).map((corner) => (
          <span
            key={corner}
            className={`absolute border-white ${kind === 'qr' ? 'size-[22%]' : 'h-[30%] w-[12%]'} ${corner}`}
          />
        ))}
        {enabled && camera.status === 'ready' && (
          // 틀과 같은 크기의 겉 상자를 0%→100% 옮겨서, 선이 틀 맨 위에서 맨 아래까지 오간다.
          <span className="motion-safe:animate-scan-line pointer-events-none absolute inset-0">
            <span className="bg-brand absolute inset-x-[6%] top-0 h-1 -translate-y-1/2 rounded-full shadow-[0_0_18px_3px_rgb(251_187_124/0.6)]" />
          </span>
        )}
      </div>

      {camera.status === 'starting' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
          <Spinner className="size-10" />
          <p className="text-body text-line-strong">카메라를 켜고 있어요</p>
        </div>
      )}
      {camera.status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/70 p-6 text-center">
          <p className="text-heading font-bold text-white">{camera.message}</p>
          <p className="text-body text-line-strong">스캐너가 있다면 스캐너로 찍어도 돼요.</p>
          <Button variant="outline" size="m" onClick={retry}>
            카메라 다시 켜기
          </Button>
        </div>
      )}
      {camera.status === 'ready' && !overlay && (
        <p className="text-body absolute inset-x-0 bottom-[5%] text-center text-white drop-shadow-[0_1px_3px_rgb(0_0_0/0.8)]">
          {hint}
        </p>
      )}
      {overlay}
    </section>
  );
}

/** 앞의 CameraScanner 가 카메라를 다 닫으면 풀리는 약속. 다음 CameraScanner 는 이걸 기다렸다가 연다. */
let cameraReleased: Promise<void> = Promise.resolve();

/** 이 스트림을 닫는다. <video> 는 이 스트림을 보여 주고 있을 때만 비운다. */
function stopStream(stream: MediaStream | null, video: HTMLVideoElement) {
  if (!stream) return;
  stream.getTracks().forEach((track) => track.stop());
  if (video.srcObject === stream) video.srcObject = null;
}

function cameraErrorMessage(error: unknown) {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return '카메라 사용이 허용되지 않았어요';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return '카메라를 찾을 수 없어요';
  if (name === 'NotReadableError') return '다른 프로그램이 카메라를 쓰고 있어요';
  if (name === 'NotSupportedError') return '이 브라우저에서는 카메라를 쓸 수 없어요';
  return '카메라를 켜지 못했어요';
}
