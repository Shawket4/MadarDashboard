/* eslint-disable */
// @ts-nocheck

/**
 * The most each size may be dialled to, by the size's label, inside the
 * group's range. A size left out goes up to the group's `max`. Replaces
 * what was stored; LEFT OUT altogether (an editor that predates it),
 * the stored ceilings stay. A size's starting amount (its own, else the
 * group's default) must not be above it.
 * @nullable
 */
export type ItemDoseInputMaxBySize = {[key: string]: number} | null;
