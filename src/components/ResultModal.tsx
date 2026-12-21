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
  /** 두 번째 버튼 (선택) */
  secondaryAction?: { label: string; onClick: () => void };
  /** 지정하면 이 시간(초) 뒤에 onAction 을 자동으로 부른다. */
  autoCloseSeconds?: number;
};

/** 이모지는 기기마다 모양이 달라서 아이콘을 직접 그린다. */
function ResultIcon({ type }: { type: ResultModalProps['type'] }) {
  const success = type === 'success';
  return (
    <span
      aria-hidden
      className={`flex size-28 items-center justify-center rounded-full ${
        success ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-14"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {success ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M12 6v7.5M12 18h.01" />}
      </svg>
    </span>
  );
}

/** 처리 결과(성공·실패) 안내. */
export function ResultModal({
  type,
  title,
  description,
  actionLabel = '확인',
  onAction,
  secondaryAction,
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
      <ResultIcon type={type} />
      <h2 id={titleId} className="font-display text-6xl">
        {title}
      </h2>
      {description && <p className="text-ink-secondary text-3xl leading-snug">{description}</p>}
      <div className={`grid w-full gap-4 ${secondaryAction ? 'grid-cols-2' : ''}`}>
        {secondaryAction && (
          <Button variant="neutral" size="lg" onClick={secondaryAction.onClick}>
            {secondaryAction.label}
          </Button>
        )}
        <Button
          variant={type === 'success' ? 'primary' : 'dark'}
          size="lg"
          fullWidth
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      </div>
      {autoCloseSeconds ? (
        <p className="text-ink-tertiary text-2xl">{secondsLeft}초 뒤에 자동으로 넘어가요</p>
      ) : null}
    </Modal>
  );
}
