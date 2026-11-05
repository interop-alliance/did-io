/*!
 * Copyright (c) 2021 Digital Bazaar, Inc. All rights reserved.
 */
import { describe, it, beforeEach, expect, vi } from 'vitest'
import { DIDResolutionError } from '@interop/data-integrity-core'
import type {
  IDidDocument,
  IDIDResolutionResult
} from '@interop/data-integrity-core'

import { CachedResolver } from '../../src/index.js'
import type { DidMethodDriver, DidResolverDriver } from '../../src/index.js'

const MOCK_DID = 'did:ex:1234'
const MOCK_DID_DOCUMENT = { id: MOCK_DID } as unknown as IDidDocument

function makeDriver(method = 'ex'): DidMethodDriver {
  return {
    method,
    fromKeyPair: vi.fn(),
    generate: vi.fn(async () => ({
      didDocument: MOCK_DID_DOCUMENT,
      keyPairs: new Map(),
      methodFor: vi.fn()
    })),
    get: vi.fn(async () => MOCK_DID_DOCUMENT),
    publicKeyToDidDoc: vi.fn(),
    publicMethodFor: vi.fn()
  } as unknown as DidMethodDriver
}

function makeResolverDriver(method = 'ex'): DidResolverDriver {
  return {
    method,
    get: vi.fn(async () => MOCK_DID_DOCUMENT)
  }
}

async function resolveWithThrow(
  resolver: CachedResolver,
  error: unknown
): Promise<IDIDResolutionResult> {
  const driver = makeResolverDriver()
  driver.get = vi.fn(async () => {
    throw error
  })
  resolver.use(driver)
  return await resolver.resolveDID({ did: MOCK_DID })
}

function cacheOptions(resolver: CachedResolver): { ttl: number; max: number } {
  return (
    resolver._cache as unknown as {
      options: { ttl: number; max: number }
    }
  ).options
}

describe('CachedResolver', () => {
  describe('constructor', () => {
    it('should default the cache ttl', () => {
      const resolver = new CachedResolver()
      expect(cacheOptions(resolver).ttl).toBe(5000)
    })

    it('should use an explicit ttl', () => {
      const resolver = new CachedResolver({ ttl: 60000 })
      expect(cacheOptions(resolver).ttl).toBe(60000)
    })

    it('should use an explicit max', () => {
      const resolver = new CachedResolver({ max: 50 })
      expect(cacheOptions(resolver).max).toBe(50)
    })

    it('should use an injected custom cache', () => {
      const cache = { memoize: vi.fn() }
      const resolver = new CachedResolver({ cache })
      expect(resolver._cache).toBe(cache)
    })
  })

  describe('use()', () => {
    it('should register a driver by method name', () => {
      const resolver = new CachedResolver()
      const driver = makeDriver('ex')
      resolver.use(driver)
      expect(resolver._methods.get('ex')).toBe(driver)
    })

    it('should register a resolve-only driver', async () => {
      const resolver = new CachedResolver()
      const driver = makeResolverDriver('ex')
      resolver.use(driver)

      const result = await resolver.get({ did: MOCK_DID })
      expect(result).toEqual(MOCK_DID_DOCUMENT)
      expect(driver.get).toHaveBeenCalledOnce()
    })
  })

  describe('get()', () => {
    let resolver: CachedResolver
    let driver: DidMethodDriver

    beforeEach(() => {
      resolver = new CachedResolver()
      driver = makeDriver('ex')
      resolver.use(driver)
    })

    it('should resolve via the registered driver', async () => {
      const result = await resolver.get({ did: MOCK_DID })
      expect(result).toEqual(MOCK_DID_DOCUMENT)
      expect(driver.get).toHaveBeenCalledOnce()
    })

    it('should accept a url alias for did', async () => {
      const result = await resolver.get({ url: MOCK_DID })
      expect(result).toEqual(MOCK_DID_DOCUMENT)
    })

    it('should return the cached result on a second call', async () => {
      await resolver.get({ did: MOCK_DID })
      await resolver.get({ did: MOCK_DID })
      expect(driver.get).toHaveBeenCalledOnce()
    })

    it('should throw if neither did nor url is given', async () => {
      await expect(resolver.get({})).rejects.toThrow(TypeError)
    })

    it('should throw if no driver is registered for the method', async () => {
      await expect(resolver.get({ did: 'did:nope:1234' })).rejects.toThrow(
        /not found/
      )
      await expect(
        resolver.get({ did: 'did:nope:1234' })
      ).rejects.toMatchObject({ name: 'NotSupportedError' })
    })
  })

  describe('resolveDID()', () => {
    let resolver: CachedResolver

    beforeEach(() => {
      resolver = new CachedResolver()
    })

    it('should wrap the get() result in a resolution envelope', async () => {
      resolver.use(makeResolverDriver())
      const result = await resolver.resolveDID({ did: MOCK_DID })
      expect(result.didDocument).toEqual(MOCK_DID_DOCUMENT)
      expect(result.didResolutionMetadata).toEqual({})
    })

    it('should delegate to the driver resolveDID() when present', async () => {
      const envelope = {
        didResolutionMetadata: {},
        didDocument: MOCK_DID_DOCUMENT,
        didDocumentMetadata: { custom: true }
      }
      const driver: DidResolverDriver = {
        ...makeResolverDriver(),
        resolveDID: vi.fn(async () => envelope)
      }
      resolver.use(driver)
      expect(await resolver.resolveDID({ did: MOCK_DID })).toEqual(envelope)
      expect(driver.get).not.toHaveBeenCalled()
    })

    it('should report methodNotSupported for an unregistered method', async () => {
      const result = await resolver.resolveDID({ did: MOCK_DID })
      expect(result.didDocument).toBeNull()
      expect(result.didResolutionMetadata.error).toBe('methodNotSupported')
    })

    it('should throw if did is missing', async () => {
      await expect(resolver.resolveDID({ did: '' })).rejects.toThrow(TypeError)
    })

    it('should map a thrown DIDResolutionError to its code', async () => {
      const result = await resolveWithThrow(
        resolver,
        new DIDResolutionError('Not found.', { code: 'notFound' })
      )
      expect(result.didDocument).toBeNull()
      expect(result.didResolutionMetadata.error).toBe('notFound')
    })

    it('should recognize a DIDResolutionError from another package copy', async () => {
      // Stands in for an instance of a duplicated
      // `@interop/data-integrity-core` copy or an error re-created across a
      // realm boundary: same name and code, but not `instanceof` the local
      // class and without a `toResolutionResult()` method.
      class ForeignDIDResolutionError extends Error {
        name = 'DIDResolutionError'
        code = 'notFound'
        problemDetails = {
          type: 'https://www.w3.org/ns/did#NOT_FOUND',
          title: 'The DID was not found.'
        }
      }
      const foreign = new ForeignDIDResolutionError('Not found.')
      const result = await resolveWithThrow(resolver, foreign)
      expect(result.didDocument).toBeNull()
      expect(result.didResolutionMetadata.error).toBe('notFound')
      expect(result.didResolutionMetadata.problemDetails).toEqual(
        foreign.problemDetails
      )
    })

    it('should classify any other error as internalError', async () => {
      const result = await resolveWithThrow(resolver, new Error('boom'))
      expect(result.didDocument).toBeNull()
      expect(result.didResolutionMetadata.error).toBe('internalError')
      expect(result.didResolutionMetadata.problemDetails?.detail).toBe('boom')
    })
  })

  describe('generate()', () => {
    it('should delegate to the registered driver', async () => {
      const resolver = new CachedResolver()
      const driver = makeDriver('ex')
      resolver.use(driver)

      const result = await resolver.generate({ method: 'ex', keyType: 'k' })
      expect(result.didDocument).toEqual(MOCK_DID_DOCUMENT)
      expect(driver.generate).toHaveBeenCalledWith({ keyType: 'k' })
    })

    it('should throw if no driver is registered for the method', async () => {
      const resolver = new CachedResolver()
      await expect(resolver.generate({ method: 'nope' })).rejects.toThrow(
        /not found/
      )
      await expect(resolver.generate({ method: 'nope' })).rejects.toMatchObject(
        { name: 'NotSupportedError' }
      )
    })

    it('should throw if the driver is resolve-only', async () => {
      const resolver = new CachedResolver()
      resolver.use(makeResolverDriver('ex'))
      await expect(resolver.generate({ method: 'ex' })).rejects.toThrow(
        /does not support generation/
      )
      await expect(resolver.generate({ method: 'ex' })).rejects.toMatchObject({
        name: 'NotSupportedError'
      })
    })
  })
})
