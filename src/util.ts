/*!
 * Copyright (c) 2026 Interop Alliance. All rights reserved.
 */

/**
 * Deep-clones a plain-JSON value (a DID document, a verification method node,
 * a context array) with `structuredClone`. An own `__proto__` key from parsed
 * JSON stays an own key rather than setting the prototype, which is why
 * drivers clone with this instead of assignment-style copies.
 *
 * @param value {T} - A plain-JSON value.
 *
 * @returns {T} A deep copy that shares no object or array with `value`.
 */
export function deepClone<T>(value: T): T {
  return structuredClone(value)
}
