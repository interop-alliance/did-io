import { describe, it, expect } from 'vitest'
import { contextsBySuite, deepClone } from '../../src/index.js'

describe('contextsBySuite', () => {
  it('maps a verification method type to its context', () => {
    expect(contextsBySuite.get('Multikey')).toBe(
      'https://w3id.org/security/multikey/v1'
    )
    expect(contextsBySuite.get('UnknownType')).toBeUndefined()
  })
})

describe('deepClone', () => {
  it('returns a copy sharing no nested object or array', () => {
    const original = { a: [{ b: 1 }], c: { d: 'x' } }
    const copy = deepClone(original)
    expect(copy).toEqual(original)
    expect(copy).not.toBe(original)
    expect(copy.a).not.toBe(original.a)
    expect(copy.a[0]).not.toBe(original.a[0])
    expect(copy.c).not.toBe(original.c)
  })

  it('keeps an own __proto__ key from parsed JSON as an own key', () => {
    const parsed = JSON.parse('{"__proto__":{"polluted":true},"x":1}')
    const copy = deepClone(parsed)
    expect(Object.hasOwn(copy, '__proto__')).toBe(true)
    expect(Object.getPrototypeOf(copy)).toBe(Object.prototype)
    expect((copy as { polluted?: boolean }).polluted).toBeUndefined()
  })
})
