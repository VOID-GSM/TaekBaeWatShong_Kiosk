'use client';

import { useEffect, useRef } from 'react';

/** 스캐너는 글자를 몇 ms 간격으로 몰아서 친다. 느린 기기에서 조금 밀려도 한 번의 스캔으로 이어 붙인다. */
const MAX_KEY_GAP_MS = 150;

type UseKeyboardScannerOptions = {
  /** false 면 읽은 값을 버린다 (처리 중이거나 안내 창이 떠 있을 때). */
  enabled: boolean;
  onScan: (text: string) => void;
  /** 이보다 짧은 입력은 스캔으로 보지 않는다. */
  minLength?: number;
};

/**
 * USB 바코드·QR 스캐너 입력을 받는다. 스캐너는 키보드처럼 글자를 빠르게 친 뒤 Enter 를 누른다.
 * 키오스크에는 글자 입력칸이 없으므로 화면 전체(window)의 키 입력을 듣는다.
 */
export function useKeyboardScanner({ enabled, onScan, minLength = 6 }: UseKeyboardScannerOptions) {
  const enabledRef = useRef(enabled);
  const onScanRef = useRef(onScan);

  useEffect(() => {
    enabledRef.current = enabled;
    onScanRef.current = onScan;
  }, [enabled, onScan]);

  useEffect(() => {
    let buffer = '';
    let lastKeyAt = 0;

    const onKeyDown = (event: KeyboardEvent) => {
      // 처리한 시각이 아니라 키가 눌린 시각으로 잰다. 카메라 인식으로 화면이 바쁘면 처리가 늦어지기 때문이다.
      const now = event.timeStamp;
      if (now - lastKeyAt > MAX_KEY_GAP_MS) buffer = '';
      lastKeyAt = now;

      if (event.key === 'Enter') {
        const text = buffer.trim();
        buffer = '';
        if (text.length < minLength) return;
        // 마지막에 누른 버튼에 포커스가 남아 있으면 Enter 가 그 버튼을 눌러 버리므로 막는다.
        event.preventDefault();
        event.stopPropagation();
        if (enabledRef.current) onScanRef.current(text);
        return;
      }

      const char = keyToChar(event);
      if (char) buffer += char;
    };

    // 버튼보다 먼저 받아야 Enter 를 막을 수 있어서 capture 로 듣는다.
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [minLength]);
}

/**
 * 누른 키를 글자로 바꾼다. 한글 입력 상태면 스캐너가 친 영문이 한글(또는 'Process')로 들어오므로
 * 그때는 물리 키(event.code)로 영문·숫자를 되살린다. (QR 토큰은 영문 소문자·숫자·하이픈이다.)
 */
function keyToChar(event: KeyboardEvent): string | null {
  const { key, code, shiftKey } = event;
  if (key.length === 1 && key.charCodeAt(0) < 128) return key;

  const letter = /^Key([A-Z])$/.exec(code);
  if (letter) return shiftKey ? letter[1] : letter[1].toLowerCase();
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(code);
  if (digit) return digit[1];
  if (code === 'Minus' || code === 'NumpadSubtract') return shiftKey ? '_' : '-';
  return null;
}
