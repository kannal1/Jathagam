/**
 * Minimal local dignity helper used by the house-strength score.
 * Deliberately independent of the full shadbala/strength module so the
 * houses module stays decoupled from sibling modules.
 */
import {
  EXALTATION, MOOLATRIKONA, NATURAL_ENEMIES, NATURAL_FRIENDS, OWN_SIGNS, RASIS,
  debilitationRasi,
} from '../core/constants.js';
import type { GrahaId } from '../core/types.js';

export type SimpleDignity =
  | 'exalted' | 'moolatrikona' | 'own' | 'friend' | 'neutral' | 'enemy' | 'debilitated';

/**
 * Minimal dignity check, in classical precedence order:
 * exaltation > moolatrikona (degree range) > own sign > natural friendship
 * with the sign lord > neutral > enmity > debilitation.
 */
export function simpleDignity(graha: GrahaId, rasi: number, degreesInRasi: number): SimpleDignity {
  if (!Number.isInteger(rasi) || rasi < 0 || rasi > 11) {
    throw new RangeError(`rasi must be an integer rasi index 0..11, got ${rasi}`);
  }
  const ex = EXALTATION[graha];
  if (ex && ex.rasi === rasi) return 'exalted';
  if (debilitationRasi(graha) === rasi) return 'debilitated';
  const mt = MOOLATRIKONA[graha];
  if (mt && mt.rasi === rasi && degreesInRasi >= mt.from && degreesInRasi < mt.to) return 'moolatrikona';
  if (OWN_SIGNS[graha].includes(rasi)) return 'own';
  const signLord = RASIS[rasi].lord;
  if (signLord === graha) return 'own';
  if (NATURAL_FRIENDS[graha].includes(signLord)) return 'friend';
  if (NATURAL_ENEMIES[graha].includes(signLord)) return 'enemy';
  return 'neutral';
}

/** Points the house lord's dignity contributes to the house-strength score. */
export const DIGNITY_POINTS: Record<SimpleDignity, number> = {
  exalted: 20, moolatrikona: 15, own: 12, friend: 6, neutral: 0, enemy: -6, debilitated: -15,
};
