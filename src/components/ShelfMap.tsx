'use client';

import { SHELVES, TIERS } from '@/lib/zone';
import type { Zone } from '@/types/api';

type ShelfMapProps = {
  value: Zone | null;
  onChange: (zone: Zone) => void;
};

/**
 * 보관 구역 선택. 앱의 보관 구역 약도(ZoneMapCard·ZoneTile)와 같은 모양으로,
 * 회색 선반 안에 구역 타일이 위칸부터 놓인다. 고른 칸은 글자 네모를 귤색으로 채운다.
 */
export function ShelfMap({ value, onChange }: ShelfMapProps) {
  return (
    <div role="radiogroup" aria-label="놓을 칸" className="grid h-full grid-cols-2 gap-3">
      {SHELVES.map((shelf) => (
        <div
          key={shelf.name}
          className="bg-neutral-soft wide:min-h-0 flex flex-col gap-1.5 rounded-lg p-2"
        >
          <p className="text-caption text-ink-secondary px-1 py-0.5">{shelf.name}</p>
          {shelf.zones.map((zone, tier) => {
            const selected = value === zone;
            return (
              <button
                key={zone}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`${zone}구역, ${shelf.name} ${TIERS[tier]}`}
                onClick={() => onChange(zone)}
                className={`pressable wide:flex-1 wide:min-h-0 flex min-h-18 items-center gap-3 rounded-md p-2 pr-4 text-left ${
                  selected ? 'ring-brand-strong shadow-brand bg-white ring-2' : 'bg-white'
                }`}
              >
                <span
                  className={`text-title wide:min-h-10 short:min-h-0 short:text-heading flex aspect-square h-full max-h-20 min-h-12 items-center justify-center rounded-sm font-bold ${
                    selected
                      ? 'bg-brand text-ink motion-safe:animate-zone-glow'
                      : 'bg-neutral-soft text-ink-tertiary'
                  }`}
                >
                  {zone}
                </span>
                <span
                  className={`text-body flex-1 text-right font-semibold ${selected ? 'text-ink' : 'text-ink-tertiary'}`}
                >
                  {TIERS[tier]}
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
