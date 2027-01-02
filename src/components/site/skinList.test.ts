import { groupSkins, orderSkins, randomSkin, stepSkin } from './skinList';

type TestSkin = { id: string; name: string; era?: string; year?: number };

const skin = (id: string, era?: string, year?: number): TestSkin => ({
  id,
  name: id.toUpperCase(),
  era,
  year,
});

const summary = (skins: TestSkin[]) =>
  groupSkins(skins).map(
    ({ era, skins: members }) => `${era}: ${members.map(({ id }) => id).join()}`
  );
const house = skin('house', 'House', 2026);

describe('groupSkins', () => {
  it('pins the house skin, then orders the eras by their first year', () => {
    expect(
      summary([
        skin('late', 'Homepage', 1999),
        skin('blog', 'Web 2.0', 2003),
        house,
        skin('early', 'Homepage', 1995),
        skin('grid', 'First web', 1997),
      ])
    ).toEqual([
      'null: house',
      'Homepage: early,late',
      'First web: grid',
      'Web 2.0: blog',
    ]);
  });

  it('breaks a tie by the name, for skins and for eras', () => {
    expect(
      summary([
        skin('b', 'Zeta', 2000),
        skin('a', 'Zeta', 2000),
        skin('c', 'Alpha', 2000),
      ])
    ).toEqual(['Alpha: c', 'Zeta: a,b']);
  });

  it('puts a skin without a year last in its era, and no era at the end', () => {
    expect(
      summary([
        skin('nothing'),
        skin('blank', ' ', 1900),
        skin('undated', 'Homepage'),
        skin('dated', 'Homepage', 1997),
        skin('only-undated', 'Lost'),
      ])
    ).toEqual([
      'Homepage: dated,undated',
      'Lost: only-undated',
      'Other: blank,nothing',
    ]);
  });

  it('makes one group per era when each era has one skin', () => {
    const skins = [skin('c', 'C', 3), skin('a', 'A', 1), skin('b', 'B', 2)];
    expect(summary(skins)).toEqual(['A: a', 'B: b', 'C: c']);
  });

  it('keeps all of 99 skins, and does not change its input', () => {
    const skins = Array.from({ length: 99 }, (unused, index) =>
      skin(`s${index}`, `Era ${index % 12}`, 2098 - index)
    );
    const before = [...skins];
    const groups = groupSkins(skins);
    expect(groups).toHaveLength(12);
    expect(new Set(orderSkins(skins)).size).toBe(99);
    groups.forEach(({ skins: members }) => {
      const years = members.map(({ year }) => year as number);
      expect(years).toEqual([...years].sort((a, b) => a - b));
    });
    expect(skins).toEqual(before);
  });

  it('accepts an empty list', () => {
    expect(groupSkins([])).toEqual([]);
  });
});

describe('stepSkin', () => {
  const skins = [skin('b', 'B', 2), house, skin('a', 'A', 1)];

  it('walks the order of the panel and wraps around', () => {
    const walk = (from: string, step: 1 | -1) => stepSkin(skins, from, step).id;
    expect(['house', 'a', 'b'].map(id => walk(id, 1))).toEqual([
      'a',
      'b',
      'house',
    ]);
    expect(['house', 'a', 'b'].map(id => walk(id, -1))).toEqual([
      'b',
      'house',
      'a',
    ]);
  });
});

describe('randomSkin', () => {
  it('never picks the current skin', () => {
    const skins = [skin('a'), skin('b'), skin('c')];
    const picks = [0, 0.49, 0.5, 0.999].map(
      value => randomSkin(skins, 'b', () => value).id
    );
    expect(picks).toEqual(['a', 'a', 'c', 'c']);
  });
});
