'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { Button } from './Button';
import { Modal } from './Modal';

type ResultModalProps = {
  type: 'success' | 'error';
  title: string;
  description?: string;
  actionLabel?: string;
  onAction: () => void;
  /** 지정하면 이 시간(초) 뒤에 onAction 을 자동으로 부른다. */
  autoCloseSeconds?: number;
};

const icons = {
  success: { emoji: '✅', ring: 'bg-success-soft' },
  error: { emoji: '⚠️', ring: 'bg-danger-soft' },
} as const;

/** 처리 결과(성공·실패) 안내. */
export function ResultModal({
  type,
  title,
  description,
  actionLabel = '확인',
  onAction,
  autoCloseSeconds,
}: ResultModalProps) {
  const titleId = useId();
  const onActionRef = useRef(onAction);
  const [secondsLeft, setSecondsLeft] = useState(autoCloseSeconds);

  useEffect(() => {
    onActionRef.current = onAction;
  }, [onAction]);

  useEffect(() => {
    if (!autoCloseSeconds) return;
    const deadline = Date.now() + autoCloseSeconds * 1000;
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) {
        window.clearInterval(timer);
        onActionRef.current();
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [autoCloseSeconds]);

  return (
    <Modal labelledBy={titleId}>
      <span
        className={`flex size-28 items-center justify-center rounded-full text-6xl ${icons[type].ring}`}
        aria-hidden
      >
        {icons[type].emoji}
      </span>
      <h2 id={titleId} className="text-5xl font-black">
        {title}
      </h2>
      {description && <p className="text-ink-secondary text-3xl leading-snug">{description}</p>}
      <Button
        variant={type === 'success' ? 'primary' : 'dark'}
        size="lg"
        fullWidth
        onClick={onAction}
      >
        {actionLabel}
      </Button>
      {autoCloseSeconds ? (
        <p className="text-ink-tertiary text-2xl">{secondsLeft}초 뒤에 자동으로 넘어가요</p>
      ) : null}
    </Modal>
  );
}
