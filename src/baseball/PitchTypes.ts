import { PITCH_TYPES, PitchTypeInfo } from '../utils/constants';

/**
 * 球種定義 — 再エクスポート
 */
export { PITCH_TYPES };
export type { PitchTypeInfo };

export function getPitchInfo(id: string): PitchTypeInfo | undefined {
  return PITCH_TYPES[id];
}

export function getAllPitchIds(): string[] {
  return Object.keys(PITCH_TYPES);
}
