'use client';

import { SHELVES, TIERS } from '@/lib/zone';
import type { Zone } from '@/types/api';

type ShelfMapProps =
  | {
      /** 구역을 눌러 고르는 모드 (기사님 택배 등록) */
      mode: 'select';
      value: Zone | null;
      onChange: (zone: Zone) => void;
      highlight?: never;
    }
  | {
      /** 택배가 있는 구역을 보여 주는 모드 (학생 택배 회수) */
      mode: 'highlight';
      highlight: Zone[];
      value?: never;
      onChange?: never;
    };

/**
 * 보관 선반 지도. 실제 선반처럼 선반 2개 × 상·중·하단으로 그린다.
 * 키오스크 화면에서 가장 눈에 띄는 요소이므로, 다른 곳에는 장식을 두지 않는다.
 */
export function ShelfMap(props: ShelfMapProps) {
  const isActive = (zone: Zone) =>
    props.mode === 'select' ? props.value === zone : props.highlight.includes(zone);

  return (
    <div className="flex h-full min-h-0 gap-6">
      {/* 단 이름 */}
      <div className="flex flex-col justify-around pt-12 pb-4">
        {TIERS.map((tier) => (
          <span key={tier} className="text-ink-tertiary text-xl font-bold">
            {tier}
          </span>
        ))}
      </div>

      {SHELVES.map((shelf) => (
        <div key={shelf.name} className="flex min-w-0 flex-1 flex-col gap-3">
          <p className="text-ink-secondary h-9 text-center text-2xl font-bold">{shelf.name}</p>
          {/* 선반 틀: 옆판과 바닥판을 굵게 그려 실제 선반처럼 보이게 한다. */}
          <div className="border-dark bg-subtle flex flex-1 flex-col gap-3 rounded-t-xl border-x-[10px] border-t-[10px] border-b-[16px] p-3">
            {shelf.zones.map((zone) => {
              const active = isActive(zone);
              const className = [
                'font-display flex flex-1 items-center justify-center rounded-lg text-7xl transition-colors',
                active
                  ? 'bg-brand text-ink motion-safe:animate-zone-glow'
                  : 'bg-white text-ink-tertiary',
                props.mode === 'select' && !active && 'active:bg-brand-soft',
                props.mode === 'highlight' && !active && 'opacity-50',
              ]
                .filter(Boolean)
                .join(' ');

              return props.mode === 'select' ? (
                <button
                  key={zone}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${zone}구역 (${shelf.name})`}
                  onClick={() => props.onChange(zone)}
                  className={className}
                >
                  {zone}
                </button>
              ) : (
                <div key={zone} className={className} aria-label={`${zone}구역`}>
                  {zone}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
