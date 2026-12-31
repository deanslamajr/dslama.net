import { Skin } from '../../contexts/Skin';

// The order for a list of skins: the house skin first, then by year. The
// manifest is already sorted by year.
export const houseFirst = (skins: Skin[]): Skin[] => [
  ...skins.filter(skin => skin.id === 'house'),
  ...skins.filter(skin => skin.id !== 'house'),
];
