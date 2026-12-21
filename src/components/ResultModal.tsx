'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { Button } from './Button';
import { Icon } from './Icon';
import { Mascot } from './Mascot';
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

/** 처리 결과 안내. 성공은 신난 마스코트, 실패는 빨간 느낌표 원으로 보여 준다. */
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
      {type === 'success' ? (
        <Mascot pose="cheer" className="w-40" />
      ) : (
        <span
          aria-hidden
          className="bg-danger-soft text-danger flex size-18 items-center justify-center rounded-full"
        >
          <Icon name="alert" className="size-10" />
        </span>
      )}
      <div className="flex flex-col gap-2">
        <h2 id={titleId} className="text-title font-bold">
          {title}
        </h2>
        {description && <p className="text-body-lg text-ink-secondary">{description}</p>}
      </div>
      <div className={`grid w-full gap-3 pt-2 ${secondaryAction ? 'grid-cols-2' : ''}`}>
        {secondaryAction && (
          <Button variant="neutral" onClick={secondaryAction.onClick}>
            {secondaryAction.label}
          </Button>
        )}
        <Button variant={type === 'success' ? 'brand' : 'dark'} fullWidth onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
      {autoCloseSeconds ? (
        <p className="text-caption text-ink-tertiary">{secondsLeft}초 뒤에 자동으로 넘어가요</p>
      ) : null}
    </Modal>
  );
}
