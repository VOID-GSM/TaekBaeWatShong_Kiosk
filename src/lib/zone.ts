import type { Zone } from '@/types/api';

/** 선반 배치. 앱의 보관 구역 약도(widgets/zone-map)와 같이 왼쪽 선반 A·B·C, 오른쪽 선반 D·E·F, 위칸부터. */
export const SHELVES: { name: string; zones: Zone[] }[] = [
  { name: '왼쪽 선반', zones: ['A', 'B', 'C'] },
  { name: '오른쪽 선반', zones: ['D', 'E', 'F'] },
];

export const TIERS = ['위칸', '가운데칸', '아래칸'] as const;

export function describeZone(zone: Zone) {
  const shelf = SHELVES.find(({ zones }) => zones.includes(zone))!;
  return `${shelf.name} ${TIERS[shelf.zones.indexOf(zone)]}`;
}
