// 'o' = seat, 'x' = pillar/gap
// Each string is the raw layout pattern per row
export const ROWS = ['A','B','C','D','E','F','G','H','I','J'] as const;
export type RowLetter = typeof ROWS[number];

// Normal layout patterns (columns 1-25 per spec)
// The pattern defines whether each physical slot is a seat or gap
export const NORMAL_PATTERNS: Record<RowLetter, string> = {
  A: 'xxxxxooooooooooxoooooooooooxx',
  B: 'xxxxoooooooooooxoooooooooooox',
  C: 'xxxooooooooooooxooooooooooooo',
  D: 'xxoooooooooooooxooooooooooooo',
  E: 'xxoooooooooooooxooooooooooooo',
  F: 'oooooooooooooooxooooooooooooo',
  G: 'oooooooooooooooxooooooooooooo',
  H: 'oooooooooooooooxooooooooooooo',
  I: 'xooooooooooooooxoooooooooooox',
  J: 'xooooooooooooooxoooooooooooxx',
};

// Stage extension: Row A modified layout
export const STAGE_EXT_PATTERN_A = 'xxxxxoooooooxxxxxxxooooooooxx';

export interface SlotInfo {
  slotIndex: number;   // physical position in the pattern (0-based)
  seatNumber: number | null; // null if pillar/gap
  row: RowLetter;
  key: string;         // e.g. "A1", "B3" – only for seats
  isGap: boolean;
}

/** Build full slot list for a row, assigning seat numbers only to 'o' cells */
export function buildRowSlots(row: RowLetter, stageExt: boolean): SlotInfo[] {
  const pattern =
    row === 'A' && stageExt
      ? STAGE_EXT_PATTERN_A
      : NORMAL_PATTERNS[row];

  let seatCounter = 0;
  return pattern.split('').map((ch, i) => {
    if (ch === 'o') {
      seatCounter++;
      return {
        slotIndex: i,
        seatNumber: seatCounter,
        row,
        key: `${row}${seatCounter}`,
        isGap: false,
      };
    }
    return {
      slotIndex: i,
      seatNumber: null,
      row,
      key: '',
      isGap: true,
    };
  });
}

/** Get all valid seat keys for a row */
export function getRowSeats(row: RowLetter, stageExt: boolean): string[] {
  return buildRowSlots(row, stageExt)
    .filter(s => !s.isGap)
    .map(s => s.key);
}

/** Get all available (unoccupied) seat keys across all rows */
export function getAllAvailable(
  occupied: Record<string, string>,
  stageExt: boolean
): string[] {
  const keys: string[] = [];
  for (const row of ROWS) {
    for (const key of getRowSeats(row, stageExt)) {
      if (!occupied[key]) keys.push(key);
    }
  }
  return keys;
}

/** Get draw pool based on mode */
export function getDrawPool(
  occupied: Record<string, string>,
  stageExt: boolean,
  childMode: boolean,
  specialMode: boolean
): string[] {
  const all = getAllAvailable(occupied, stageExt);
  if (childMode) {
    const rowA = all.filter(k => k.startsWith('A'));
    return rowA.length > 0 ? rowA : all;
  }
  if (specialMode) {
    const rowJ = all.filter(k => k.startsWith('J'));
    return rowJ.length > 0 ? rowJ : all;
  }
  return all;
}
