/**
 * @jest-environment jsdom
 */
import { keepPlace } from './keepPlace';

const scrollBy = jest.fn();
let tops: number[];
let height: number;

beforeEach(() => {
  scrollBy.mockClear();
  window.scrollBy = scrollBy;
  window.innerHeight = 800;
  document.body.innerHTML =
    '<main class="page"><ol><li class="item"></li><li class="item"></li></ol></main>';
  document.querySelectorAll('.item').forEach((item, index) => {
    item.getBoundingClientRect = () =>
      ({
        top: tops[index],
        bottom: tops[index] + height,
        height,
      }) as DOMRect;
  });
});

it('puts the same point of the item back in the middle of the screen', () => {
  Object.defineProperty(window, 'scrollY', { value: 500, configurable: true });
  [tops, height] = [[-100, 300], 200];
  keepPlace(() => {
    [tops, height] = [[-300, 700], 400];
  });
  // Half of the second item was above the middle, at 400.
  expect(scrollBy).toHaveBeenCalledWith({ top: 500, behavior: 'instant' });
});

it('leaves a page that is at the top alone', () => {
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
  [tops, height] = [[0, 300], 200];
  const change = jest.fn();
  keepPlace(change);
  expect(change).toHaveBeenCalledTimes(1);
  expect(scrollBy).not.toHaveBeenCalled();
});
