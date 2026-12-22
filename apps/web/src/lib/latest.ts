/**
 * Keeps slow answers from replacing newer ones. Call `next()` before each
 * request; the check it returns is true only while no newer one has started.
 */
export function createLatest() {
  let current = 0;
  return {
    next() {
      current += 1;
      const mine = current;
      return () => mine === current;
    },
  };
}
