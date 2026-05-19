/**
 * Sanitizes an object for Firestore write operations.
 * Firestore rejects `undefined` values, so we filter out undefined keys
 * and convert any undefined values into `null`.
 */
export function sanitize<T extends object>(obj: T): Partial<T> {
  if (obj === null || obj === undefined) return {};

  const sanitizeValue = (val: any): any => {
    if (val === undefined) return null;
    if (val === null) return null;
    if (Array.isArray(val)) {
      return val.map(sanitizeValue);
    }
    if (typeof val === 'object' && val !== null) {
      // Check if it's a plain object (not Date, etc.)
      if (val.constructor === Object) {
        return Object.fromEntries(
          Object.entries(val).map(([k, v]) => [k, sanitizeValue(v)])
        );
      }
    }
    return val;
  };

  return Object.fromEntries(
    Object.entries(obj)
      .filter(([_, v]) => v !== undefined)
      .map(([k, v]) => [k, sanitizeValue(v)])
  ) as Partial<T>;
}
export default sanitize;
