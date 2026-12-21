import type { Zone } from '@/types/api';

/** 선반 배치. A~C 는 1번 선반 상·중·하단, D~F 는 2번 선반 상·중·하단 (서버 Zone enum 설명과 같다). */
export const SHELVES: { name: string; zones: Zone[] }[] = [
  { name: '1번 선반', zones: ['A', 'B', 'C'] },
  { name: '2번 선반', zones: ['D', 'E', 'F'] },
];

export const TIERS = ['상단', '중단', '하단'] as const;

export function describeZone(zone: Zone) {
  const shelfIndex = SHELVES.findIndex((shelf) => shelf.zones.includes(zone));
  const tierIndex = SHELVES[shelfIndex].zones.indexOf(zone);
  return `${SHELVES[shelfIndex].name} ${TIERS[tierIndex]}`;
}
