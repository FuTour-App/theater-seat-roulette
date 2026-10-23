'use client';

import { ROWS, RowLetter, buildRowSlots } from '@/lib/seatLayout';

type OccupiedType = 'normal' | 'child' | 'special';

interface SeatGridProps {
  occupied: Record<string, OccupiedType>;
  highlightKey: string | null;
  stageExt: boolean;
}

export default function SeatGrid({ occupied, highlightKey, stageExt }: SeatGridProps) {
  return (
    <div className="seat-grid-wrap">
      {/* Column number header */}
      <div className="col-header-wrap">
        {ROWS.map(row => {
          const slots = buildRowSlots(row as RowLetter, stageExt);
          const seats = slots.filter(s => !s.isGap);
          return (
            <div key={row} className="seat-row">
              <div className="row-label">{row}</div>
              {slots.map((slot, i) => {
                if (slot.isGap) {
                  return <div key={i} className="slot gap" />;
                }
                const key = slot.key;
                const occ = occupied[key];
                const isHighlight = key === highlightKey;

                let cls = 'slot seat';
                if (isHighlight) cls += ' highlight';
                else if (occ === 'child') cls += ' child-occ';
                else if (occ === 'special') cls += ' special-occ';
                else if (occ === 'normal') cls += ' occupied';

                return (
                  <div key={i} className={cls} title={key}>
                    <span className="seat-num">{slot.seatNumber}</span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
