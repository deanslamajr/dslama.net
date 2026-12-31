import { Skin } from '../../contexts/Skin';

// What the order needs. A skin.json always has an era and a year, but one bad
// entry must not break the list.
type ListedSkin = Pick<Skin, 'id' | 'name'> &
  Partial<Pick<Skin, 'era' | 'year'>>;

// `era` is null for the pinned house skin.
export type SkinGroup<T> = { era: string | null; skins: T[] };

const PINNED_ID = 'house';
const NO_ERA = 'Other';

const yearOf = ({ year }: ListedSkin) => year ?? Infinity;

// Infinity minus Infinity is not a number, so compare without a subtraction.
const compare = <V extends string | number>(a: V, b: V) => {
  if (a === b) return 0;
  return a < b ? -1 : 1;
};

const byYearThenName = (a: ListedSkin, b: ListedSkin) =>
  compare(yearOf(a), yearOf(b)) ||
  a.name.localeCompare(b.name) ||
  compare(a.id, b.id);

// The house skin alone, without an era, then one group per era. The eras follow
// the year of their first skin. The skins without an era come last.
export const groupSkins = <T extends ListedSkin>(
  skins: T[]
): SkinGroup<T>[] => {
  const eras = new Map<string, T[]>();
  skins
    .filter(({ id }) => id !== PINNED_ID)
    .sort(byYearThenName)
    .forEach(skin => {
      const era = skin.era?.trim() || NO_ERA;
      eras.set(era, [...(eras.get(era) || []), skin]);
    });

  const groups = Array.from(eras, ([era, members]) => ({
    era,
    skins: members,
  }));
  groups.sort(
    (a, b) =>
      compare(Number(a.era === NO_ERA), Number(b.era === NO_ERA)) ||
      compare(yearOf(a.skins[0]), yearOf(b.skins[0])) ||
      a.era.localeCompare(b.era)
  );
  const pinned = skins.filter(({ id }) => id === PINNED_ID);
  return pinned.length ? [{ era: null, skins: pinned }, ...groups] : groups;
};

// The order of the panel as one list.
export const orderSkins = <T extends ListedSkin>(skins: T[]): T[] =>
  groupSkins(skins).flatMap(group => group.skins);

// The skin `step` places after the skin `id`. The list wraps around.
export const stepSkin = <T extends ListedSkin>(
  skins: T[],
  id: string,
  step: 1 | -1
): T => {
  const ordered = orderSkins(skins);
  const index = ordered.findIndex(skin => skin.id === id);
  return ordered[(index + step + ordered.length) % ordered.length];
};

// Any skin but `id`. `random` returns a number from 0 to just under 1.
export const randomSkin = <T extends ListedSkin>(
  skins: T[],
  id: string,
  random: () => number = Math.random
): T => {
  const others = skins.filter(skin => skin.id !== id);
  return others[Math.floor(random() * others.length)];
};
