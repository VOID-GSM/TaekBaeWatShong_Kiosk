import Image from 'next/image';

/** 택배왔숑 마스코트(귤색 고양이). 앱(APP shared/ui/mascot)과 같은 그림이다. */
const poses = {
  /** 택배 상자를 든 모습 — 대표 이미지 */
  box: { src: '/mascot/box.png', width: 720, height: 623 },
  /** 신나서 손을 든 모습 — 완료·성공 */
  cheer: { src: '/mascot/cheer.png', width: 600, height: 441 },
  /** 엎드려 자는 모습 — 대기·빈 상태 */
  sleep: { src: '/mascot/sleep.png', width: 600, height: 361 },
  /** 앉아 있는 모습 — 안내 */
  sit: { src: '/mascot/sit.png', width: 584, height: 472 },
} as const;

export type MascotPose = keyof typeof poses;

type MascotProps = {
  pose?: MascotPose;
  /** 가로 크기 클래스 (예: w-55). 세로는 그림 비율을 따른다. */
  className?: string;
  priority?: boolean;
};

export function Mascot({ pose = 'box', className = 'w-28', priority }: MascotProps) {
  const { src, width, height } = poses[pose];
  return (
    <Image
      src={src}
      alt=""
      width={width}
      height={height}
      priority={priority}
      draggable={false}
      className={`h-auto ${className}`}
    />
  );
}
