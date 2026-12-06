/** Throws a `RangeError` with `message` when `value` is `NaN` or ±Infinity. */
export const assertFinite = (value: number, message: string) => {
  if (!Number.isFinite(value)) {
    throw new RangeError(message);
  }
};
