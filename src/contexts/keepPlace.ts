// The parts of a page that every skin shows, in the same order.
const PARTS = '.page .item, .about-bio > *';

// Changes the look of the page and keeps the reader at the same text. The same
// pixel position would show other text, because each skin has its own heights.
export const keepPlace = (change: () => void): void => {
  const middle = window.innerHeight / 2;
  const part =
    window.scrollY > 0
      ? Array.from(document.querySelectorAll(PARTS)).find(
          element => element.getBoundingClientRect().bottom > middle
        )
      : undefined;
  const before = part?.getBoundingClientRect();

  change();

  if (!part || !before || before.height === 0) return;
  // The point of the part that was in the middle of the screen, from 0 to 1.
  const share = Math.max(0, (middle - before.top) / before.height);
  const after = part.getBoundingClientRect();
  window.scrollBy({
    top: after.top + share * after.height - middle,
    behavior: 'instant',
  });
};
