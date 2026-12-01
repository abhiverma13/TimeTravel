/** Throws as a database call does when MongoDB cannot be reached; use it as a mocked model method's implementation. */
export function simulatedOutage(): never {
  throw new Error('Simulated database outage');
}

/** The error MongoDB gives when a write would break a unique index, as two requests saving the same thing at once get. */
export function duplicateKeyError(collection: string, index: string): Error {
  return Object.assign(new Error(`E11000 duplicate key error collection: ${collection} index: ${index}`), { code: 11000 });
}
